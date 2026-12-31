"""Entry point: blender -b --factory-startup -P tools/modeling/run.py -- <folder/scene> [key=value ...]"""
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True


def main():
    arguments = sys.argv[sys.argv.index('--') + 1:]
    options = dict(item.split('=', 1) for item in arguments[1:])
    out = options.pop('out', os.path.join(HERE, 'out'))
    os.makedirs(out, exist_ok=True)
    module = importlib.import_module('scenes.' + arguments[0].replace('/', '.'))
    module.run(out, **options)
    print('DONE', arguments[0])


main()
