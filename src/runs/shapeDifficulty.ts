/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs: hand-made drawing-from-memory difficulty for all 276 Classic shapes.
// Judged per shape on how hard it is to REMEMBER and REPRODUCE after a short look:
//   T1 iconic, one simple outline, nothing to count (circle, square, heart, L)
//   T2 familiar, a few features or one count to remember (pentagon, 5-point star, cherry)
//   T3 familiar objects with several parts, or curves/counts that are easy to get slightly wrong
//   T4 detailed objects, exact counts above 6, abstract loops
//   T5 many parts / fine detail, or abstract figures with no everyday reference (Lissajous, 10-petal flower)
// Not derived from geometric complexity or category alone. Phase 3 calibrates it with real per-shape scores.
export const SHAPE_TIER: Record<string, 1 | 2 | 3 | 4 | 5> = {
  // geometric (50)
  circle: 1, ellipse: 1, "polygon-3": 1, "polygon-4": 1, semicircle: 1, diamond: 1, "wave-1": 1, "rounded-rect": 1,
  "polygon-5": 2, trapezoid: 2, parallelogram: 2, "zigzag-3": 2, "crescent-moon": 2, "star-4": 2, "spiral-1": 2, plus: 2, "star-5": 2, "polygon-6": 2, "zigzag-4": 2, "wave-2": 2,
  "polygon-7": 3, "zigzag-5": 3, "spiral-2": 3, "wave-3": 3, "star-6": 3, "flower-3": 3, "flower-4": 3, "gear-6": 3,
  "spiral-3": 4, "star-7": 4, "star-8": 4, "lissajous-1-3": 4, "lissajous-2-3": 4, "flower-5": 4, "flower-6": 4, "gear-8": 4, "spiral-4": 4,
  "lissajous-3-4": 5, "lissajous-3-5": 5, "lissajous-2-5": 5, "lissajous-4-5": 5, "lissajous-5-6": 5, "lissajous-4-7": 5, "star-9": 5, "star-10": 5, "flower-7": 5, "flower-8": 5, "flower-9": 5, "flower-10": 5, "gear-10": 5,
  // alphabet (26)
  "alphabet-l": 1, "alphabet-v": 1, "alphabet-u": 1, "alphabet-c": 1, "alphabet-o": 1, "alphabet-z": 1, "alphabet-t": 1, "alphabet-x": 1, "alphabet-n": 1,
  "alphabet-j": 2, "alphabet-s": 2, "alphabet-m": 2, "alphabet-w": 2, "alphabet-y": 2, "alphabet-k": 2, "alphabet-f": 2, "alphabet-a": 2, "alphabet-d": 2, "alphabet-p": 2, "alphabet-e": 2, "alphabet-h": 2, "alphabet-i": 2,
  "alphabet-r": 3, "alphabet-q": 3, "alphabet-g": 3, "alphabet-b": 3,
  // symbols (20)
  "sym-checkmark": 1, "sym-heart": 1, "sym-flag": 1,
  "sym-xmark": 2, "sym-arrow": 2, "sym-lightning": 2, "sym-infinity": 2, "sym-hourglass": 2, "sym-cross": 2, "sym-exclamation": 2,
  "sym-diamond": 3, "sym-musicnote": 3, "sym-shield": 3, "sym-peace": 3, "sym-question": 3, "sym-bell": 3, "sym-clover": 3, "sym-target": 3, "sym-speechbubble": 3,
  "sym-anchor": 4,
  // calligraphy (20)
  "calli-gentlearc": 1, "calli-swoosh": 1,
  "calli-s-curve": 2, "calli-zcurve": 2, "calli-loop": 2, "calli-ribbon": 2,
  "calli-figure8": 3, "calli-ribbontwist": 3, "calli-windingpath": 3, "calli-doublewave": 3, "calli-swirl": 3, "calli-heartflourish": 3,
  "calli-ornatefigure8": 4, "calli-loosespiral": 4, "calli-doubleloop": 4, "calli-pretzelloop": 4, "calli-crosshatchloop": 4,
  "calli-spiraltail": 5, "calli-tripleloopribbon": 5, "calli-cascadingloops": 5,
  // nature (20)
  "nat-raindrop": 1, "nat-leaf": 1, "nat-moon": 1,
  "nat-cloud": 2, "nat-acorn": 2, "nat-mountain": 2, "nat-rainbow": 2, "nat-oceanwave": 2,
  "nat-seedling": 3, "nat-tree": 3, "nat-volcano": 3, "nat-stormcloud": 3, "nat-tulip": 3,
  "nat-sun": 4, "nat-mushroom": 4, "nat-flower": 4, "nat-cactus": 4,
  "nat-feather": 5, "nat-snowflake": 5, "nat-palmtree": 5,
  // food (20)
  "food-egg": 1,
  "food-cherry": 2, "food-lollipop": 2, "food-donut": 2, "food-strawberry": 2, "food-banana": 2,
  "food-pretzel": 3, "food-coffeecup": 3, "food-apple": 3, "food-hotdog": 3, "food-icecream": 3, "food-cheesewedge": 3, "food-waffle": 3,
  "food-cookie": 4, "food-pizza": 4, "food-carrot": 4, "food-cupcake": 4, "food-watermelon": 4,
  "food-hamburger": 5, "food-grapes": 5,
  // sports (20)
  "sport-hockeystick": 1,
  "sport-podium": 2, "sport-tennisball": 2, "sport-stopwatch": 2, "sport-basketball": 2, "sport-golfclub": 2, "sport-dumbbell": 2,
  "sport-volleyball": 3, "sport-racket": 3, "sport-bowlingpin": 3, "sport-jumprope": 3, "sport-skateboard": 3, "sport-baseballcap": 3, "sport-whistle": 3,
  "sport-soccer": 4, "sport-americanfootball": 4, "sport-trophy": 4, "sport-swimgoggles": 4, "sport-medal": 4,
  "sport-finishflag": 5,
  // universal (20)
  "univ-heart": 1,
  "univ-bluetooth": 2, "univ-power": 2, "univ-noentry": 2, "univ-cross": 2, "univ-warning": 2, "univ-female": 2, "univ-male": 2,
  "univ-atsign": 3, "univ-peace": 3, "univ-globe": 3, "univ-wifi": 3, "univ-compass": 3,
  "univ-recycle": 4, "univ-atom": 4, "univ-yinyang": 4, "univ-radioactive": 4,
  "univ-fingerprint": 5, "univ-dna": 5, "univ-biohazard": 5,
  // transportation (20)
  "trans-roadsign": 2, "trans-sailboat": 2,
  "trans-airplane": 3, "trans-rocket": 3, "trans-trafficlight": 3, "trans-hotairballoon": 3, "trans-kayak": 3,
  "trans-tractor": 4, "trans-truck": 4, "trans-scooter": 4, "trans-helicopter": 4, "trans-bicycle": 4, "trans-ship": 4, "trans-submarine": 4, "trans-bus": 4,
  "trans-motorcycle": 5, "trans-tram": 5, "trans-train": 5, "trans-car": 5, "trans-firetruck": 5,
  // home (20)
  "home-pictureframe": 1,
  "home-mirror": 2, "home-lamp": 2, "home-clock": 2, "home-window": 2, "home-door": 2, "home-house": 2, "home-mug": 2,
  "home-chair": 3, "home-hammer": 3, "home-candle": 3, "home-umbrella": 3, "home-table": 3, "home-key": 3,
  "home-bed": 4, "home-bathtub": 4, "home-scissors": 4, "home-broom": 4, "home-teapot": 4,
  "home-sofa": 5,
  // fantasy (20)
  "fant-potionbottle": 2, "fant-wizardhat": 2,
  "fant-treasurechest": 3, "fant-fairywings": 3, "fant-cauldron": 3, "fant-mermaidtail": 3, "fant-gem": 3, "fant-ghost": 3, "fant-crystalball": 3, "fant-shield": 3,
  "fant-griffinwing": 4, "fant-skull": 4, "fant-key": 4, "fant-witchsbroom": 4, "fant-wand": 4, "fant-sword": 4,
  "fant-phoenix": 5, "fant-scroll": 5, "fant-castle": 5, "fant-crown": 5,
  // animals (20)
  "ani-mouse": 3, "ani-duck": 3, "ani-fish": 3,
  "ani-bird": 4, "ani-snail": 4, "ani-dog": 4, "ani-cat": 4, "ani-fox": 4, "ani-rabbit": 4, "ani-frog": 4, "ani-pig": 4, "ani-butterfly": 4, "ani-bear": 4,
  "ani-elephant": 5, "ani-owl": 5, "ani-penguin": 5, "ani-horse": 5, "ani-sheep": 5, "ani-turtle": 5, "ani-lion": 5,
};
