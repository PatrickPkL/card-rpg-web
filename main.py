import argparse
import sys
import os

# ensure project dir is on path when run from elsewhere
sys.path.insert(0, os.path.dirname(__file__))


def main() -> None:
    parser = argparse.ArgumentParser(description="Crônicas das Cartas Arcanas")
    parser.add_argument("--terminal", action="store_true", help="Executar em modo terminal (texto)")
    parser.add_argument("--seed", type=int, default=None, help="Semente da jornada")
    parser.add_argument("--act", type=int, default=1, help="Ato inicial (acima de 5 ativa o Modo Infinito)")
    args = parser.parse_args()

    def iniciar_terminal() -> None:
        from game.engine import main_menu
        main_menu(seed=args.seed, act=args.act)

    try:
        if args.terminal:
            iniciar_terminal()
        else:
            try:
                from ui.gui import run_gui
                run_gui()
            except Exception as e:
                print(f"Falha ao iniciar interface gráfica ({e}). Iniciando modo terminal...")
                iniciar_terminal()
    except KeyboardInterrupt:
        print("\nSaindo...")


if __name__ == "__main__":
    main()
