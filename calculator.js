(function initCalculator(global) {
const defaultInputs = Object.freeze({
  heatingPowerKw: 7500,
  heatingGroups: 2,
  storageKwh: 60000,
  steamDemandTph: 5,
  installHeightM: 6,
});

const requiredPositiveFields = [
  ["heatingPowerKw", "加热功率"],
  ["heatingGroups", "加热组数"],
  ["storageKwh", "储热量"],
  ["steamDemandTph", "蒸汽需求"],
  ["installHeightM", "安装高度"],
];

function toNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return Number.NaN;
  }

  return Number(value);
}

function normalizeInput(rawInput) {
  return Object.fromEntries(
    Object.entries(defaultInputs).map(([key]) => [key, toNumber(rawInput[key])]),
  );
}

function validateInput(input) {
  const errors = [];

  for (const [key, label] of requiredPositiveFields) {
    if (!Number.isFinite(input[key]) || input[key] <= 0) {
      errors.push(`${label}必须为正数`);
    }
  }

  if (Number.isFinite(input.installHeightM) && input.installHeightM <= 1) {
    errors.push("安装高度必须大于 1m");
  }

  return errors;
}

function createLine(category, name, quantity, unitPrice) {
  return {
    category,
    name,
    quantity,
    unitPrice,
    totalPrice: quantity * unitPrice,
  };
}

function calculateEstimate(rawInput) {
  const input = normalizeInput(rawInput);
  const errors = validateInput(input);

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      input,
      items: [],
      totalPrice: null,
      unitPricePerKw: null,
      unitPricePerKwh: null,
      bodyArea: null,
      length: null,
      width: null,
    };
  }

  const {
    heatingPowerKw: power,
    heatingGroups: groups,
    storageKwh: storage,
    steamDemandTph: steam,
    installHeightM: height,
  } = input;

  const supportBrickQty = (height - 1) * (height - 1) * 0.57 * 1.526 * groups * 3;
  const storageBrickQty = (storage * 1.05) / 350 * 3.6 - supportBrickQty;
  const length =
    groups * 2 * 0.2 * 3 +
    storageBrickQty / 2.8 / (height - 1) / (height - 1) +
    0.57 * groups * 3 +
    2 +
    1;
  const width = height + 1;
  const bodyArea = length * width;
  const shellArea = length * width + (length + width) * 2 * (height - 0.4);
  const mainCabinetUnitPrice = power * 13;

  const items = [
    createLine("本体", "加热丝（KG）", (power * 1000) / 207 * 0.2, 7.5),
    createLine("本体", "支撑砖（吨）", supportBrickQty, 3800),
    createLine("本体", "储能砖（吨）", storageBrickQty, 2600),
    createLine("本体", "支撑（组）", groups * 6 * 10, 150),
    createLine("本体", "云母板（㎡）", groups * 1.2 * (height - 1) * 3, 800),
    createLine(
      "本体",
      "垫层砖（吨）",
      ((groups * 2 * 0.2 * 3 +
        (storageBrickQty / 2.8 / (height - 1) / (height - 1) + 0.57 * groups * 3 + 2)) *
        height *
        0.5 *
        2),
      2200,
    ),
    createLine("本体", "保温（吨）", shellArea * 0.4 * 0.22, 8000),
    createLine("本体", "本体钢材（吨）", (shellArea * 30) / 1000, 6000),
    createLine("本体", "外壳（㎡）", shellArea, 140),
    createLine("本体", "检修门(个）", 4, 2500),
    createLine("本体", "接线钢带（吨）", groups * 3 * ((height - 1) / 0.134) * 0.05 * 0.005 * 8, 30000),
    createLine("换热", "蒸发器（t/h）", steam, 110000),
    createLine("换热", "配套风机（t/h）", steam, 58000),
    createLine("换热", "补水系统（t/h）", steam, 25000),
    createLine("换热", "纯水机（t/h）", steam, 23000),
    createLine("换热", "电线（t/h）", steam, 10000),
    createLine("换热", "换热风道", steam, 30000),
    createLine("配电", "主线柜", 1, mainCabinetUnitPrice),
    createLine("配电", "计量柜", 1, mainCabinetUnitPrice),
    createLine("配电", "PT柜", 1, mainCabinetUnitPrice),
    createLine("配电", "分线柜", 1, mainCabinetUnitPrice),
    createLine("配电", "接触器柜", groups, groups * 35000),
    createLine("配电", "电线", power, 15),
    createLine("配电", "PLC", 1, power * groups * steam),
    createLine("配电", "配电变频柜", 1, steam * 30000),
    createLine("安装费", "含运费", power, 100),
  ];

  const totalPrice = items.reduce((sum, item) => sum + item.totalPrice, 0);

  return {
    ok: true,
    errors: [],
    input,
    items,
    totalPrice,
    unitPricePerKw: totalPrice / power,
    unitPricePerKwh: totalPrice / storage,
    bodyArea,
    length,
    width,
  };
}

const api = {
  calculateEstimate,
  defaultInputs,
  normalizeInput,
  validateInput,
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
}

global.Estimator = api;
})(globalThis);
