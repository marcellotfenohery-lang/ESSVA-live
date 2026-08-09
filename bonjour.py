"""Petit programme d'application de salutation."""

from __future__ import annotations

import sys


def afficher_bonjour(nom: str = "monde") -> str:
    """Retourne un message de salutation personnalisé."""
    return f"Bonjour, {nom} !"


def main() -> None:
    """Point d'entrée principal de l'application."""
    nom = sys.argv[1] if len(sys.argv) > 1 else "monde"
    print(afficher_bonjour(nom))


if __name__ == "__main__":
    main()
