// The first six puzzles for each friend, all checked to be solvable. s: start, stars: things to get, clouds: blocked squares.
const LEVELS = {
  1: [
    {"n":4,"s":12,"stars":[],"clouds":[]},
    {"n":4,"s":12,"stars":[1],"clouds":[]},
    {"n":4,"s":14,"stars":[3,8],"clouds":[]},
    {"n":5,"s":23,"stars":[12,5],"clouds":[]},
    {"n":5,"s":23,"stars":[6,2,14],"clouds":[]},
    {"n":5,"s":23,"stars":[2,12,3],"clouds":[]}
  ],
  2: [
    {"n":4,"s":13,"stars":[11],"clouds":[]},
    {"n":4,"s":14,"stars":[8],"clouds":[]},
    {"n":4,"s":9,"stars":[8,14],"clouds":[]},
    {"n":5,"s":23,"stars":[17,7],"clouds":[]},
    {"n":5,"s":9,"stars":[11,7,16],"clouds":[3,21]},
    {"n":5,"s":22,"stars":[12,24,23,13],"clouds":[3,2,9]}
  ],
  3: [
    {"n":4,"s":15,"stars":[0],"clouds":[]},
    {"n":4,"s":8,"stars":[2],"clouds":[]},
    {"n":4,"s":10,"stars":[8,7],"clouds":[]},
    {"n":5,"s":15,"stars":[9,17],"clouds":[]},
    {"n":5,"s":14,"stars":[20,18,12],"clouds":[19,17]},
    {"n":5,"s":7,"stars":[3,5,1,19],"clouds":[20,11,23]}
  ],
  4: [
    {"n":4,"s":12,"stars":[4],"clouds":[]},
    {"n":4,"s":8,"stars":[10],"clouds":[]},
    {"n":4,"s":12,"stars":[0,5],"clouds":[]},
    {"n":5,"s":18,"stars":[24,1],"clouds":[]},
    {"n":5,"s":9,"stars":[19,0,5],"clouds":[22,4]},
    {"n":5,"s":7,"stars":[21,18,23,16],"clouds":[3,10,13]}
  ],
  5: [
    {"n":4,"s":14,"stars":[2],"clouds":[]},
    {"n":4,"s":10,"stars":[0],"clouds":[]},
    {"n":4,"s":8,"stars":[1,0],"clouds":[]},
    {"n":5,"s":17,"stars":[21,4],"clouds":[]},
    {"n":5,"s":16,"stars":[8,12,21],"clouds":[9,23]},
    {"n":5,"s":11,"stars":[15,21,8,9],"clouds":[10,14,3]}
  ],
  6: [
    {"n":4,"s":12,"stars":[13],"clouds":[]},
    {"n":4,"s":14,"stars":[6],"clouds":[]},
    {"n":4,"s":13,"stars":[8,7],"clouds":[]},
    {"n":5,"s":16,"stars":[14,22],"clouds":[]},
    {"n":5,"s":6,"stars":[11,5,13],"clouds":[14,21]},
    {"n":5,"s":21,"stars":[12,3,7,9],"clouds":[16,10,6]}
  ]
};
