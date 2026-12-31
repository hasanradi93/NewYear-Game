"""Entry point: blender -b --factory-startup -P tools/modeling/run.py -- <scene> [key=value ...]

<year>/road/art   a scene of one year, in years/<year>/modeling/scenes/road/art.py
letter/seal       a scene for all years, in tools/modeling/scenes/letter/seal.py
"""
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
YEARS = os.path.join(HERE, '..', '..', 'years')
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True


def main():
    arguments = sys.argv[sys.argv.index('--') + 1:]
    options = dict(item.split('=', 1) for item in arguments[1:])
    out = options.pop('out', os.path.join(HERE, 'out'))
    os.makedirs(out, exist_ok=True)
    first, _, rest = arguments[0].partition('/')
    if first.isdigit():
        # Folders with the same name grow together: `models` then holds the shared things and those of this year.
        sys.path.insert(1, os.path.abspath(os.path.join(YEARS, first, 'modeling')))
    module = importlib.import_module('scenes.' + (rest if first.isdigit() else arguments[0]).replace('/', '.'))
    module.run(out, **options)
    print('DONE', arguments[0])


main()
