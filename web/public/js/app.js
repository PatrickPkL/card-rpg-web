import { CLASSES, UPGRADE_NAMES } from "../../shared/data/classes.js";
import { helpLines } from "../../shared/run.js";
import { applyUpgrade, canUpgrade, upgradeCost } from "../../shared/meta.js";
import { SoloGame } from "./solo.js";
import { MultiplayerView } from "./multiplayerView.js";
import {
  clearSave,
  exportBackup,
  hasSave,
  importBackup,
  loadGame,
  loadMeta,
  saveMeta,
} from "./storage.js";
import {
  clear,
  h,
  button,
  chip,
  panel,
  toast,
  statLine,
  confirmAction,
} from "./ui.js";

const upgradeLabels = {
  vida: "+5 HP inicial",
  ouro: "+15 Ouro inicial",
  drop: "+10% de chance de drop",
  lendaria: "Desbloquear armas lendárias",
};

const upgradeKeys = ["vida", "ouro", "drop", "lendaria"];

class App {
  constructor(root) {
    this.root = root;
    this.screen = "menu";
  }

  render() {
    clear(this.root);
    this.meta = loadMeta();
    if (this.screen === "sanctuary") this.renderSanctuary();
    else if (this.screen === "help") this.renderHelp();
    else if (this.screen === "backup") this.renderBackup();
    else this.renderMenu();
  }

  renderMenu() {
    const save = hasSave() ? loadGame() : null;
    const shell = h("div", { class: "menu-shell" });
    const hero = h(
      "section",
      { class: "hero" },
      h("div", { class: "hero-glow" }),
      h("div", { class: "eyebrow" }, "Card RPG · Web"),
      h("h1", {}, "Crônicas das Cartas Arcanas"),
      h(
        "p",
        { class: "hero-text" },
        "Monte seu baralho, atravesse cinco atos e enfrente a Deusa da Morte. Progresso salvo no navegador, multiplayer local e LAN por WebSocket.",
      ),
      h(
        "div",
        { class: "hero-stats" },
        chip("Essência", this.meta.essence),
        chip("Corridas", this.meta.runs),
        chip("Vitórias", this.meta.wins),
        chip("Abates", this.meta.kills),
        chip("Armas", this.meta.weapons_found),
        chip("Lendárias", this.meta.unlocked_legendary ? "Sim" : "Não"),
      ),
      h(
        "div",
        { class: "hero-actions" },
        button("Nova corrida", () => this.newRun(save, false), { className: "primary big" }),
        button(
          "Continuar",
          () => this.continueRun(),
          { className: "secondary big", disabled: !save },
        ),
        button("Modo Infinito", () => this.newRun(save, true), { className: "secondary big" }),
        button("Multijogador", () => this.openMultiplayer(), { className: "ghost big" }),
      ),
    );
    shell.appendChild(hero);
    const grid = h(
      "div",
      { class: "menu-grid" },
      panel(
        "Santuário Arcano",
        h("p", { class: "muted" }, "Gaste essência em melhorias permanentes."),
        h("div", { class: "summary-grid" }, statLine("Essência", this.meta.essence), statLine("Melhor Ato Infinito", this.meta.best_endless_act)),
        button("Abrir santuário", () => {
          this.screen = "sanctuary";
          this.render();
        }, { className: "secondary" }),
      ),
      panel(
        "Jornada atual",
        save
          ? h(
              "div",
              {},
              h("p", {}, `${save.player.char_class} · Ato ${save.act}`),
              h("p", { class: "muted" }, `HP ${save.player.hp}/${save.player.max_hp} · Ouro ${save.player.gold} · ${save.player.deck.length} cartas`),
              button("Continuar corrida", () => this.continueRun(), { className: "primary" }),
            )
          : h("p", { class: "muted" }, "Nenhuma corrida salva. Comece uma nova jornada."),
      ),
      panel(
        "Ajuda",
        h("p", { class: "muted" }, "Regras, classes, status e controles."),
        button("Como jogar", () => {
          this.screen = "help";
          this.render();
        }, { className: "ghost" }),
      ),
      panel(
        "Backup",
        h("p", { class: "muted" }, "Exporte ou importe savegame e meta_save em JSON."),
        button("Gerenciar backup", () => {
          this.screen = "backup";
          this.render();
        }, { className: "ghost" }),
      ),
    );
    shell.appendChild(grid);
    const footer = h(
      "footer",
      { class: "footer" },
      h("span", {}, "Python original preservado · Versão web independente"),
      h("span", {}, `Node ${navigator.userAgent.includes("Windows") ? "· Windows" : ""}`),
    );
    shell.appendChild(footer);
    this.root.appendChild(shell);
  }

  newRun(existingSave, endless = false) {
    const start = () => {
      const solo = new SoloGame(this.root, { onExit: () => this.render() });
      solo.showClassPicker(endless);
    };
    if (existingSave) {
      confirmAction("Iniciar uma nova corrida substituirá o save atual. Continuar?", start);
    } else {
      start();
    }
  }

  continueRun() {
    const solo = new SoloGame(this.root, { onExit: () => this.render() });
    if (!solo.load()) {
      toast("Nenhum save válido encontrado.", "error");
      this.render();
    }
  }

  openMultiplayer() {
    const view = new MultiplayerView(this.root, { onExit: () => this.render() });
    view.render();
  }

  renderSanctuary() {
    const shell = h("div", { class: "menu-shell narrow" });
    shell.appendChild(
      h(
        "header",
        { class: "page-head" },
        button("Voltar", () => {
          this.screen = "menu";
          this.render();
        }, { className: "ghost small" }),
        h("div", {}, h("div", { class: "eyebrow" }, "Progresso permanente"), h("h1", {}, "Santuário Arcano")),
        chip("Essência", this.meta.essence),
      ),
    );
    const list = h("div", { class: "upgrade-list" });
    for (const key of upgradeKeys) {
      const cost = upgradeCost(this.meta, key);
      const affordable = canUpgrade(this.meta, key);
      const level = this.meta.upgrades[key] || 0;
      list.appendChild(
        h(
          "div",
          { class: "upgrade-row" },
          h(
            "div",
            {},
            h("strong", {}, UPGRADE_NAMES[key] || key),
            h("div", { class: "muted" }, upgradeLabels[key]),
            h("div", { class: "muted" }, `Nível ${level}`),
          ),
          button(`Comprar · ${cost} essência`, () => {
            if (!applyUpgrade(this.meta, key)) {
              toast("Essência insuficiente.", "error");
              return;
            }
            saveMeta(this.meta);
            toast("Aprimoramento adquirido.");
            this.render();
          }, { className: "secondary", disabled: !affordable }),
        ),
      );
    }
    shell.appendChild(
      panel(
        "Melhorias",
        h("p", { class: "muted" }, "Cada compra aumenta o custo daquele aprimoramento."),
        list,
      ),
    );
    shell.appendChild(
      h(
        "div",
        { class: "summary-grid" },
        statLine("Corridas", this.meta.runs),
        statLine("Vitórias", this.meta.wins),
        statLine("Abates", this.meta.kills),
        statLine("Armas encontradas", this.meta.weapons_found),
        statLine("Melhor Ato Infinito", this.meta.best_endless_act),
        statLine("Lendárias", this.meta.unlocked_legendary ? "Desbloqueadas" : "Bloqueadas"),
      ),
    );
    this.root.appendChild(shell);
  }

  renderHelp() {
    const shell = h("div", { class: "menu-shell narrow" });
    shell.appendChild(
      h(
        "header",
        { class: "page-head" },
        button("Voltar", () => {
          this.screen = "menu";
          this.render();
        }, { className: "ghost small" }),
        h("div", {}, h("div", { class: "eyebrow" }, "Guia rápido"), h("h1", {}, "Como jogar")),
      ),
    );
    const content = h("div", { class: "help-list" });
    for (const line of helpLines()) content.appendChild(h("p", {}, line));
    content.appendChild(
      h(
        "div",
        { class: "class-reference" },
        ...Object.entries(CLASSES).map(([classId, definition]) =>
          h(
            "div",
            { class: "class-ref" },
            h("strong", {}, definition.name),
            h("span", { class: "muted" }, `HP ${definition.max_hp} · Energia ${definition.max_energy} · Ouro ${definition.gold}`),
            h("p", { class: "muted" }, definition.description),
          ),
        ),
      ),
    );
    shell.appendChild(panel("Manual", content));
    this.root.appendChild(shell);
  }

  renderBackup() {
    const shell = h("div", { class: "menu-shell narrow" });
    shell.appendChild(
      h(
        "header",
        { class: "page-head" },
        button("Voltar", () => {
          this.screen = "menu";
          this.render();
        }, { className: "ghost small" }),
        h("div", {}, h("div", { class: "eyebrow" }, "Savegame + meta_save"), h("h1", {}, "Backup")),
        button("Apagar tudo", () => {
          confirmAction("Apagar save e meta permanentemente?", () => {
            clearSave();
            localStorage.removeItem("meta_save");
            toast("Dados apagados.");
            this.render();
          });
        }, { className: "danger small" }),
      ),
    );
    const textarea = h("textarea", {
      class: "backup-text",
      spellcheck: false,
      value: exportBackup(),
    });
    const file = h("input", {
      type: "file",
      accept: ".json,application/json",
      onChange: async (event) => {
        const selected = event.currentTarget.files?.[0];
        if (!selected) return;
        textarea.value = await selected.text();
      },
    });
    shell.appendChild(
      panel(
        "Exportar",
        h("p", { class: "muted" }, "Copie o JSON ou baixe um arquivo."),
        textarea,
        h(
          "div",
          { class: "combat-actions" },
          button("Copiar", async () => {
            try {
              await navigator.clipboard.writeText(textarea.value);
              toast("Backup copiado.");
            } catch {
              textarea.select();
              toast("Selecione e copie manualmente.");
            }
          }, { className: "secondary" }),
          button("Baixar JSON", () => {
            const blob = new Blob([textarea.value], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const anchor = h("a", { href: url, download: "cartas-arcanas-backup.json" });
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
          }, { className: "ghost" }),
        ),
      ),
    );
    shell.appendChild(
      panel(
        "Importar",
        h("p", { class: "muted" }, "O import substitui o save atual. O JSON precisa conter meta_save."),
        file,
        h(
          "div",
          { class: "combat-actions" },
          button("Importar JSON acima", () => {
            try {
              importBackup(textarea.value);
              toast("Backup importado.");
              this.screen = "menu";
              this.render();
            } catch (error) {
              toast(error.message || "Backup inválido.", "error");
            }
          }, { className: "primary" }),
        ),
      ),
    );
    this.root.appendChild(shell);
  }
}

const root = document.getElementById("app");
const app = new App(root);
app.render();
