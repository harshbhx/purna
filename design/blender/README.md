# Purna's pictures and models, made by code

Every still life, the home in the film at the top of the site, and every 3D model in the headset and the Lens comes from these Python files, run in [Blender](https://www.blender.org)'s own Python module. There are no bought models, no downloaded textures and no AI pictures: each thing is built from formulas, lit by one soft light from the upper left, and photographed.

## What makes what

| Folder | Makes | Where it goes next |
|---|---|---|
| `kit/` | The plate, bowl, mug, glasses, pill box, phone, clock, book, drawing and daisy, seen from straight above, each with its own soft shadow. `--only turn` makes the plate turning and being eaten. | `family/scripts/brand/pictures.py` and `story.py` turn them into the site's pictures |
| `home/` | His hands, the table, and the whole house and garden from above, in one shape for a laptop and one for a phone | `family/scripts/brand/story.py` |
| `room/` | The evening room, all the way round, and a cast of it for the picture to hang on. Each lamp's light is kept by itself, so left and right can be evened out after the render, and measured | `room/web/` goes to `family/web/public/models/` |
| `models/` | The clay lamp, daisy, teacup, apple, biscuit and felt mat as 3D models: whole, broken on the left and broken on the right, from the same points and the same pictures, so only the shape tells them apart | `web/*.glb` goes to `family/web/public/models/` for headsets; `tools/scripts/models.py` packs `snap/*.glb` into the Lens |

## Run it

```sh
python -m venv .venv && . .venv/bin/activate     # Python 3.13, the version bpy 5.3 is built for
pip install -r requirements.txt
cd ../../family && npm ci && cd -                # the words on the drawing and the book use the site's own font

python kit/kit.py --only plate --quick           # a small, rough one, in seconds
python home/home.py --shot wide --scale .35 --spp 24
python models/models.py --only lamp --quick
```

A full set is slow without a graphics card: the still lifes take hours on two cores, the whole home about twenty minutes, the evening room an hour and a quarter, and the models ten. `--resume` goes on where a stopped render was.

Each file starts with every command it knows. The colours, the light and the camera are fixed at the top, so a new thing made here will belong with the rest.
