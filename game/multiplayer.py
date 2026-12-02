from __future__ import annotations

import copy
import json
import socket
import time
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional, Sequence, Tuple

from entities.classes import CLASSES
from entities.combatant import Enemy, Player
from entities.weapons import create_weapon


MULTIPLAYER_CARDS: Dict[str, Dict[str, Any]] = {
    "golpe_duplo": {"id": "golpe_duplo", "name": "Golpe Duplo", "damage": 7, "hits": 2, "block": 0},
    "investida": {"id": "investida", "name": "Investida", "damage": 10, "hits": 1, "block": 3},
    "barreira": {"id": "barreira", "name": "Barreira", "damage": 0, "hits": 0, "block": 12},
    "sopro_vital": {"id": "sopro_vital", "name": "Sopro Vital", "damage": 0, "hits": 0, "block": 0, "heal": 6},
    "almas_compartilhadas": {"id": "almas_compartilhadas", "name": "Almas Compartilhadas", "damage": 8, "hits": 1, "block": 4},
    "tempestade_espiritual": {"id": "tempestade_espiritual", "name": "Tempestade Espiritual", "damage": 5, "hits": 3, "block": 0},
}

DECK_IDS = list(MULTIPLAYER_CARDS.keys())


@dataclass
class MpPlayer:
    name: str
    class_id: str
    max_hp: int = 70
    hp: int = 70
    deck: List[str] = field(default_factory=lambda: list(DECK_IDS))
    hand: List[int] = field(default_factory=list)
    energy: int = 3
    block: int = 0
    statuses: Dict[str, int] = field(default_factory=dict)
    potions: List[str] = field(default_factory=list)
    relics: List[str] = field(default_factory=list)
    gold: int = 0
    ready: bool = False


@dataclass
class MpSlot:
    nome: str = ""
    class_id: str = "guerreiro"
    pronto: bool = False
    conectado: bool = False


@dataclass
class MpLobby:
    max_players: int = 2
    slots: List[MpSlot] = field(default_factory=list)
    started: bool = False

    def available(self) -> int:
        return sum(1 for slot in self.slots if slot.conectado)

    def ready_count(self) -> int:
        return sum(1 for slot in self.slots if slot.pronto and slot.conectado)

    def can_start(self) -> bool:
        return not self.started and self.available() >= 2 and self.ready_count() >= max(2, self.max_players)


@dataclass
class MpState:
    players: List[MpPlayer] = field(default_factory=list)
    active_index: int = 0
    enemies: List[Dict[str, Any]] = field(default_factory=list)
    turn: int = 1
    status: str = "lobby"
    log: List[str] = field(default_factory=list)
    gold: int = 0
    floor: int = 0
    max_players: int = 2
    pvp: bool = False
    draft_options: List[str] = field(default_factory=list)
    drafted: Dict[str, str] = field(default_factory=dict)


@dataclass
class MpResult:
    ok: bool = True
    messages: List[str] = field(default_factory=list)
    payload: Any = None


class NetworkPeer:
    def __init__(self, sock: socket.socket):
        self.sock = sock
        self.buffer = b""

    def send(self, obj: Any) -> bool:
        try:
            dados = (json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8")
            self.sock.sendall(dados)
            return True
        except OSError:
            return False

    def recv(self, timeout: float = 0.0) -> Optional[Any]:
        try:
            self.sock.settimeout(timeout)
            while b"\n" not in self.buffer:
                chunk = self.sock.recv(4096)
                if not chunk:
                    return None
                self.buffer += chunk
            linha, self.buffer = self.buffer.split(b"\n", 1)
            if not linha.strip():
                return None
            return json.loads(linha.decode("utf-8"))
        except socket.timeout:
            return {}
        except (OSError, ValueError):
            return None

    def close(self) -> None:
        try:
            self.sock.close()
        except OSError:
            pass


class HostServer:
    def __init__(self, host: str = "0.0.0.0", port: int = 7777):
        self.host = host
        self.port = int(port)
        self.sock: Optional[socket.socket] = None
        self._peers: List[NetworkPeer] = []

    @property
    def peers(self) -> List[NetworkPeer]:
        return list(self._peers)

    def listen(self, backlog: int = 3) -> bool:
        try:
            self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self.sock.bind((self.host, self.port))
            self.sock.listen(max(2, backlog))
            self.sock.settimeout(0.25)
            return True
        except OSError:
            self.sock = None
            return False

    def accept_peer(self, timeout: float = 0.25) -> Optional[NetworkPeer]:
        if self.sock is None:
            return None
        try:
            self.sock.settimeout(timeout)
            conn, _ = self.sock.accept()
        except socket.timeout:
            return None
        except OSError:
            return None
        peer = NetworkPeer(conn)
        self._peers.append(peer)
        return peer

    def broadcast(self, obj: Any) -> None:
        for peer in list(self._peers):
            if not peer.send(obj):
                self._peers.remove(peer)
                peer.close()

    def close(self) -> None:
        for peer in self._peers:
            peer.close()
        self._peers.clear()
        if self.sock is not None:
            try:
                self.sock.close()
            except OSError:
                pass
            self.sock = None


class ClientConnector:
    def __init__(self, host: str = "127.0.0.1", port: int = 7777):
        self.host = host
        self.port = int(port)

    @staticmethod
    def connect(host: str = "127.0.0.1", port: int = 7777) -> Optional[NetworkPeer]:
        try:
            sock = socket.create_connection((host, int(port)), timeout=2)
            return NetworkPeer(sock)
        except OSError:
            return None


def _classe(nome: str, class_id: str) -> MpPlayer:
    definition = CLASSES.get(class_id, CLASSES["guerreiro"])
    return MpPlayer(
        name=nome or definition.name,
        class_id=definition.id,
        max_hp=definition.max_hp,
        hp=definition.max_hp,
        relics=[definition.start_relic],
        statuses={"forca": 0, "vulneravel": 0, "fraqueza": 0},
    )


def _inimigo(indice: int, pvp: bool, player_count: int) -> Dict[str, Any]:
    nomes = ["Goblin de Treino", "Lobo da Fronteira", "Cultista Fanático", "Guardião Infernal"]
    hp = int((34 + indice * 14) * (0.8 + 0.2 * player_count))
    return {
        "id": f"mp_inimigo_{indice}",
        "name": nomes[indice % len(nomes)],
        "hp": hp,
        "max_hp": hp,
        "block": 0,
        "statuses": {"vulneravel": 0, "forca": 0},
        "damage": 5 + indice * 2,
    }


class MultiplayerGame:
    def __init__(
        self,
        mode: str = "local",
        player_names: Optional[Sequence[str]] = None,
        player_classes: Optional[Sequence[str]] = None,
        max_players: int = 2,
        pvp: bool = False,
        peer: Optional[NetworkPeer] = None,
        is_host: bool = False,
        port: int = 7777,
        host: str = "127.0.0.1",
        seed: Optional[int] = None,
        is_pvp: bool = False,
    ):
        self.mode = mode
        self.seed = seed
        self.max_players = max(2, min(4, int(max_players)))
        self.pvp = bool(pvp or is_pvp)
        self.is_host = bool(is_host)
        self.peer = peer
        self.peers: List[NetworkPeer] = [peer] if peer is not None else []
        self.server: Optional[HostServer] = None
        self.lobby = MpLobby(self.max_players)
        self.state = MpState(max_players=self.max_players, pvp=self.pvp)

        nomes = list(player_names or ["Jogador 1", "Jogador 2"])
        classes = list(player_classes or ["guerreiro", "mago"])
        while len(nomes) < self.max_players:
            nomes.append(f"Jogador {len(nomes) + 1}")
        while len(classes) < self.max_players:
            classes.append(classes[-1] if classes else "guerreiro")

        if mode in ("local", "hotseat"):
            self.state.players = [_classe(nomes[i], classes[i]) for i in range(self.max_players)]
            self.lobby.slots = [
                MpSlot(nome=self.state.players[i].name, class_id=self.state.players[i].class_id, pronto=True, conectado=True)
                for i in range(self.max_players)
            ]
            self.lobby.started = True
            self._start_combat()
        else:
            self.lobby.slots = [MpSlot() for _ in range(self.max_players)]
            if is_host:
                self.server = HostServer("0.0.0.0", port)
                self.server.listen(backlog=max(3, self.max_players))
                self.server.broadcast({"type": "lobby", "lobby": asdict(self.lobby)})

    @property
    def status(self) -> str:
        return self.state.status

    @property
    def turno(self) -> int:
        return self.state.turn

    def add_player(self, nome: str, class_id: str, conectado: bool = True) -> bool:
        if len(self.state.players) >= self.max_players:
            return False
        if any(slot.nome == nome for slot in self.lobby.slots if slot.nome):
            return False
        player = _classe(nome, class_id)
        self.state.players.append(player)
        indice = len(self.state.players) - 1
        if indice < len(self.lobby.slots):
            self.lobby.slots[indice] = MpSlot(nome=nome, class_id=class_id, conectado=conectado)
        self.state.log.append(f"{player.name} entrou na sala como {player.class_id}.")
        return True

    def set_ready(self, index: int, ready: bool = True) -> MpResult:
        if not 0 <= index < len(self.lobby.slots):
            return MpResult(False, ["Slot inválido."])
        self.lobby.slots[index].pronto = bool(ready)
        if index < len(self.state.players):
            self.state.players[index].ready = bool(ready)
        self.state.log.append(f"{self.lobby.slots[index].nome or 'Jogador'} está {'pronto' if ready else 'não pronto'}.")
        return MpResult(True, [f"Pronto: {ready}."])

    def all_ready(self) -> bool:
        return self.lobby.can_start() or (len(self.state.players) >= 2 and all(p.ready for p in self.state.players))

    def start_lobby(self) -> MpResult:
        if len(self.state.players) < 2:
            return MpResult(False, ["São necessários pelo menos 2 jogadores."])
        for player in self.state.players:
            player.ready = True
        for slot in self.lobby.slots:
            slot.pronto = True
            slot.conectado = True
        self.lobby.started = True
        self._start_combat()
        if self.is_host:
            self._broadcast_state()
        return MpResult(True, ["Sala iniciada."])

    def _start_combat(self) -> None:
        self.state.enemies = [_inimigo(i, self.pvp, len(self.state.players)) for i in range(2)]
        self.state.turn = 1
        self.state.active_index = 0
        self.state.status = "playing"
        self.state.draft_options = []
        self.state.drafted = {}
        for player in self.state.players:
            player.hand = list(DECK_IDS[:3])
            player.energy = 3
            player.block = 0
        self.state.log.append("Combate iniciado. " + ("Turnos alternados entre jogadores." if self.pvp else "Cooperação!"))
        self.state.log.append("PASSAR TURNO: clique em PRÓXIMO JOGADOR ou use a ação End Turn.")

    def _broadcast_state(self) -> None:
        if self.server is not None:
            self.server.broadcast({"type": "state", "state": self.snapshot()})

    def _send_result(self, result: MpResult) -> None:
        if self.server is not None:
            self.server.broadcast({"type": "result", "messages": result.messages})
        elif self.peer is not None:
            self.peer.send({"type": "result", "messages": result.messages})

    def snapshot(self) -> Dict[str, Any]:
        return {"state": asdict(self.state), "lobby": asdict(self.lobby)}

    def apply_snapshot(self, data: Dict[str, Any]) -> None:
        state_data = data.get("state", data)
        if isinstance(state_data, dict) and "state" in state_data:
            state_data = state_data["state"]
        jogadores = [MpPlayer(**p) for p in state_data.get("players", [])]
        self.state = MpState(
            players=jogadores,
            active_index=int(state_data.get("active_index", 0)),
            enemies=list(state_data.get("enemies", [])),
            turn=int(state_data.get("turn", 1)),
            status=state_data.get("status", "lobby"),
            log=list(state_data.get("log", [])),
            gold=int(state_data.get("gold", 0)),
            floor=int(state_data.get("floor", 0)),
            max_players=int(state_data.get("max_players", self.max_players)),
            pvp=bool(state_data.get("pvp", self.pvp)),
            draft_options=list(state_data.get("draft_options", [])),
            drafted=dict(state_data.get("drafted", {})),
        )
        lobby_data = data.get("lobby")
        if lobby_data:
            self.lobby = MpLobby(
                max_players=int(lobby_data.get("max_players", self.max_players)),
                slots=[MpSlot(**slot) for slot in lobby_data.get("slots", [])],
                started=bool(lobby_data.get("started", False)),
            )

    def poll(self) -> None:
        if self.server is not None:
            novo = self.server.accept_peer(0.01)
            if novo is not None:
                novo.send({"type": "lobby", "lobby": asdict(self.lobby)})
            for peer in list(self.server.peers):
                msg = peer.recv(0.01)
                if msg is None:
                    self.server.peers.remove(peer)
                    peer.close()
                    self.state.log.append("Um jogador desconectou. A partida continua.")
                    continue
                if msg:
                    self._handle_message(msg, peer)
            return
        if self.peer is None:
            return
        msg = self.peer.recv(0.01)
        if msg is None:
            self.state.log.append("Conexão com o servidor encerrada.")
            self.peer.close()
            self.peer = None
            return
        if msg:
            self._handle_message(msg)

    def _handle_message(self, msg: Dict[str, Any], peer: Optional[NetworkPeer] = None) -> None:
        tipo = msg.get("type")
        if tipo == "join":
            self.add_player(str(msg.get("name", "Jogador")), str(msg.get("class_id", "guerreiro")), conectado=True)
            self._broadcast_state()
        elif tipo == "ready":
            self.set_ready(int(msg.get("index", 0)), bool(msg.get("ready", True)))
            self._broadcast_state()
        elif tipo == "start":
            self.start_lobby()
        elif tipo == "lobby":
            lobby_data = msg.get("lobby", {})
            self.lobby = MpLobby(
                max_players=int(lobby_data.get("max_players", self.max_players)),
                slots=[MpSlot(**slot) for slot in lobby_data.get("slots", [])],
                started=bool(lobby_data.get("started", False)),
            )
        elif tipo == "state":
            self.apply_snapshot(msg)
        elif tipo == "result":
            for texto in msg.get("messages", []):
                self.state.log.append(str(texto))
        elif tipo == "action":
            resultado = self.action(msg.get("action", {}))
            self._send_result(resultado)
            self._broadcast_state()

    def action(self, payload: Dict[str, Any]) -> MpResult:
        if self.peer is not None and self.server is None:
            pacote = dict(payload)
            pacote.setdefault("type", "action")
            self.peer.send(pacote)
            return MpResult(True, ["Ação enviada ao servidor."])
        tipo = payload.get("type", payload.get("action", ""))
        if tipo == "play_card":
            return self.play_card(
                int(payload.get("player_index", self.state.active_index)),
                int(payload.get("hand_index", 0)),
                payload.get("target_index"),
            )
        if tipo == "end_turn":
            return self.end_turn(int(payload.get("player_index", self.state.active_index)))
        if tipo == "use_potion":
            return self.use_potion(int(payload.get("player_index", self.state.active_index)), int(payload.get("slot", 0)))
        if tipo == "draft":
            return self.draft(int(payload.get("player_index", 0)), str(payload.get("card_id", "")))
        if tipo == "join":
            self.add_player(str(payload.get("name", "Jogador")), str(payload.get("class_id", "guerreiro")))
            return MpResult(True, ["Jogador adicionado."])
        if tipo == "ready":
            return self.set_ready(int(payload.get("index", 0)), bool(payload.get("ready", True)))
        if tipo == "start":
            return self.start_lobby()
        return MpResult(False, ["Ação desconhecida."])

    @property
    def active(self) -> Optional[MpPlayer]:
        if not self.state.players:
            return None
        return self.state.players[self.state.active_index % len(self.state.players)]

    def _alvo(self, target_index: Optional[int], player_index: int) -> Optional[Dict[str, Any]]:
        vivos = [e for e in self.state.enemies if int(e.get("hp", 0)) > 0]
        if not vivos:
            return None
        if target_index is not None and 0 <= int(target_index) < len(self.state.enemies):
            alvo = self.state.enemies[int(target_index)]
            if int(alvo.get("hp", 0)) > 0:
                return alvo
        return vivos[0]

    def play_card(
        self, player_index: int, hand_index: int, target_index: Optional[int] = None, force: bool = False
    ) -> MpResult:
        if self.state.status != "playing":
            return MpResult(False, ["A sala ainda não iniciou."])
        if not force and player_index != self.state.active_index:
            return MpResult(False, [f"É a vez de {self.active.name if self.active else 'ninguém'}."])
        if not 0 <= player_index < len(self.state.players):
            return MpResult(False, ["Jogador inválido."])
        player = self.state.players[player_index]
        if not 0 <= hand_index < len(player.hand):
            return MpResult(False, ["Carta inválida."])
        card_id = player.hand.pop(hand_index)
        card = MULTIPLAYER_CARDS[card_id]
        if player.energy < 1:
            player.hand.insert(hand_index, card_id)
            return MpResult(False, ["Energia insuficiente."])
        player.energy -= 1
        mensagens = [f"{player.name} jogou {card['name']}."]
        if self.pvp:
            oponentes = [i for i in range(len(self.state.players)) if i != player_index]
            alvo_idx = int(target_index) if target_index is not None else (oponentes[0] if oponentes else player_index)
            if 0 <= alvo_idx < len(self.state.players) and alvo_idx != player_index:
                alvo = self.state.players[alvo_idx]
                dano = int(card.get("damage", 0)) + player.statuses.get("forca", 0)
                for _ in range(int(card.get("hits", 1))):
                    bloqueado = min(alvo.block, dano)
                    alvo.block -= bloqueado
                    alvo.hp = max(0, alvo.hp - (dano - bloqueado))
                mensagens.append(f"{alvo.name} recebeu o ataque.")
        else:
            alvo = self._alvo(target_index, player_index)
            if alvo is not None:
                dano = int(card.get("damage", 0)) + player.statuses.get("forca", 0)
                for _ in range(int(card.get("hits", 1))):
                    bloqueado = min(int(alvo.get("block", 0)), dano)
                    alvo["block"] = int(alvo.get("block", 0)) - bloqueado
                    alvo["hp"] = max(0, int(alvo.get("hp", 0)) - (dano - bloqueado))
                mensagens.append(f"{alvo.get('name', 'Inimigo')} recebeu o ataque.")
        if card.get("block"):
            player.block += int(card["block"])
            mensagens.append(f"{player.name} ganhou {card['block']} de Escudo.")
        if card.get("heal"):
            cura = min(player.max_hp - player.hp, int(card["heal"]))
            player.hp += cura
            mensagens.append(f"{player.name} curou {cura} HP.")
        self.state.log.extend(mensagens)
        self._check_finish()
        return MpResult(True, mensagens)

    def end_turn(self, player_index: int, force: bool = False) -> MpResult:
        if self.state.status != "playing":
            return MpResult(False, ["A sala ainda não iniciou."])
        if not force and player_index != self.state.active_index:
            return MpResult(False, [f"É a vez de {self.active.name if self.active else 'ninguém'}."])
        mensagens: List[str] = []
        if not self.pvp:
            for player in self.state.players:
                if player.hp > 0:
                    player.block = 0
            for enemy in self.state.enemies:
                if int(enemy.get("hp", 0)) <= 0:
                    continue
                alvo = next((p for p in self.state.players if p.hp > 0), None)
                if alvo is None:
                    break
                dano = int(enemy.get("damage", 5))
                bloqueado = min(alvo.block, dano)
                alvo.block -= bloqueado
                alvo.hp = max(0, alvo.hp - (dano - bloqueado))
                mensagens.append(f"{enemy.get('name', 'Inimigo')} atacou {alvo.name} por {dano - bloqueado}.")
        else:
            mensagens.append("Turno passado sem dano de inimigos no modo PvP.")
        proximo = self._proximo_index(player_index)
        self.state.active_index = proximo
        self.state.turn += 1
        if 0 <= proximo < len(self.state.players):
            proximo_jogador = self.state.players[proximo]
            proximo_jogador.energy = 3
            proximo_jogador.block = 0
            mensagens.append(f"PASSAR TURNO: próximo jogador é {proximo_jogador.name}.")
        self.state.log.extend(mensagens)
        self._check_finish()
        return MpResult(True, mensagens)

    def _proximo_index(self, atual: int) -> int:
        total = len(self.state.players)
        if total <= 1:
            return 0
        for deslocamento in range(1, total + 1):
            candidato = (atual + deslocamento) % total
            if self.state.players[candidato].hp > 0:
                return candidato
        return (atual + 1) % total

    def use_potion(self, player_index: int, slot: int) -> MpResult:
        if not 0 <= player_index < len(self.state.players):
            return MpResult(False, ["Jogador inválido."])
        player = self.state.players[player_index]
        if not 0 <= slot < len(player.potions):
            return MpResult(False, ["Poção inválida."])
        player.potions.pop(slot)
        cura = min(player.max_hp - player.hp, 20)
        player.hp += cura
        mensagem = f"{player.name} usou uma poção e curou {cura} HP."
        self.state.log.append(mensagem)
        return MpResult(True, [mensagem])

    def _check_finish(self) -> None:
        if self.pvp:
            vivos = [p for p in self.state.players if p.hp > 0]
            if len(vivos) <= 1:
                self.state.status = "finished"
                vencedor = vivos[0].name if vivos else "ninguém"
                self.state.log.append(f"Vitória de {vencedor}!")
                return
        if all(int(e.get("hp", 0)) <= 0 for e in self.state.enemies):
            self.state.status = "draft"
            self.state.draft_options = list(DECK_IDS[:3])
            self.state.drafted = {}
            self.state.log.append("Vitória! Escolham uma carta de recompensa.")
        if all(p.hp <= 0 for p in self.state.players):
            self.state.status = "finished"
            self.state.log.append("Derrota da equipe.")

    def start_draft(self) -> MpResult:
        self.state.status = "draft"
        self.state.draft_options = list(DECK_IDS[:3])
        self.state.drafted = {}
        return MpResult(True, ["Escolha de recompensa iniciada."])

    def draft(self, player_index: int, card_id: str) -> MpResult:
        if self.state.status != "draft":
            return MpResult(False, ["Não há recompensa pendente."])
        if card_id not in self.state.draft_options:
            return MpResult(False, ["Carta indisponível."])
        if not 0 <= player_index < len(self.state.players):
            return MpResult(False, ["Jogador inválido."])
        jogador = self.state.players[player_index]
        self.state.drafted[jogador.name] = card_id
        jogador.deck.append(card_id)
        self.state.log.append(f"{jogador.name} escolheu {MULTIPLAYER_CARDS[card_id]['name']}.")
        if len(self.state.drafted) >= len([p for p in self.state.players if p.hp > 0]):
            self.state.floor += 1
            self.state.status = "playing"
            self._start_combat()
            self.state.floor += 0
        return MpResult(True, ["Recompensa registrada."])

    def disconnect(self) -> None:
        if self.server is not None:
            self.server.close()
        if self.peer is not None:
            self.peer.close()
            self.peer = None
        self.peers.clear()

    @staticmethod
    def loopback_test() -> bool:
        jogo = MultiplayerGame(
            mode="local",
            player_names=["Host", "Cliente", "Terceiro"],
            player_classes=["guerreiro", "mago", "ladino"],
            max_players=3,
        )
        if len(jogo.state.players) != 3:
            return False
        first = jogo.play_card(0, 0, 0)
        if not first.ok:
            return False
        jogo.end_turn(0)
        jogo.end_turn(1)
        if jogo.state.active_index != 2:
            return False
        snapshot = jogo.snapshot()
        copia = MultiplayerGame(mode="local", max_players=2)
        copia.apply_snapshot(snapshot)
        return len(copia.state.players) == 3 and copia.state.log == jogo.state.log


def loopback_test() -> bool:
    return MultiplayerGame.loopback_test()
