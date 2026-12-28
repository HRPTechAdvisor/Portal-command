#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cc -std=c11 -Wall -Wextra -Werror -O2 -c engine/reference.c -o "$work/reference.o"
c++ -std=c++17 -Wall -Wextra -Werror -O2 engine/verify.cpp "$work/reference.o" -o "$work/verify" -lm
"$work/verify"
