"""Do all scenes and models still load? Run this after a change in kit/ or models/, or after moving files. It renders nothing.

    bash tools/modeling/render.sh 2027/checks/load_all

Loads every Python file of the shared kit and of the year, and names the ones that are broken.
"""
import importlib
import os
import sys


def names(place):
    for kind in ('kit', 'models', 'scenes'):
        for folder, _folders, files in os.walk(os.path.join(place, kind)):
            for file in sorted(files):
                if file.endswith('.py'):
                    yield os.path.relpath(os.path.join(folder, file), place)[:-3].replace(os.sep, '.')


def run(_out):
    places = [place for place in sys.path if os.path.basename(place) == 'modeling']
    everything = [name for place in places for name in names(place)]
    broken = 0
    for name in everything:
        try:
            importlib.import_module(name)
        except Exception as problem:  # Every kind of problem is worth a line, and the others should be tried too.
            broken += 1
            print(f'Error in {name}: {problem!r}')
    print(f'DONE {len(everything) - broken} of {len(everything)} files load, from {len(places)} folders')
    if broken:
        raise RuntimeError(f'{broken} files are broken')
