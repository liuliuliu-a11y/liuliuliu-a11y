const { calculateEstimate, defaultInputs } = window.Estimator;

const form = document.querySelector("#estimate-form");
const notice = document.querySelector("#notice");
const resetButton = document.querySelector("#reset-button");
const detailBody = document.querySelector("#detail-body");

const inputs = [...form.elements].filter((element) => element.matches("input"));

const outputNodes = {
  totalPrice: document.querySelector("#totalPrice"),
  unitPricePerKw: document.querySelector("#unitPricePerKw"),
  unitPricePerKwh: document.querySelector("#unitPricePerKwh"),
  bodyArea: document.querySelector("#bodyArea"),
  length: document.querySelector("#length"),
  width: document.querySelector("#width"),
};

const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const decimalFormatter = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactDecimalFormatter = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
});

function readFormInput() {
  return Object.fromEntries(inputs.map((input) => [input.name, input.value]));
}

function setOutputsPending(message) {
  for (const node of Object.values(outputNodes)) {
    node.textContent = "--";
  }

  if (detailBody) {
    detailBody.innerHTML = "";
  }
  notice.textContent = message;
  notice.hidden = false;
}

function renderOutputs(result) {
  outputNodes.totalPrice.textContent = currencyFormatter.format(result.totalPrice);
  outputNodes.unitPricePerKw.textContent = `${decimalFormatter.format(result.unitPricePerKw)} 元/kW`;
  outputNodes.unitPricePerKwh.textContent = `${decimalFormatter.format(result.unitPricePerKwh)} 元/kWh`;
  outputNodes.bodyArea.textContent = `${decimalFormatter.format(result.bodyArea)} ㎡`;
  outputNodes.length.textContent = `${decimalFormatter.format(result.length)} m`;
  outputNodes.width.textContent = `${compactDecimalFormatter.format(result.width)} m`;
}

function renderDetailRows(items) {
  if (!detailBody) {
    return;
  }

  detailBody.innerHTML = items
    .map(
      (item) => `
        <tr>
          <td>${item.category}</td>
          <td>${item.name}</td>
          <td>${compactDecimalFormatter.format(item.quantity)}</td>
          <td>${currencyFormatter.format(item.unitPrice)}</td>
          <td>${currencyFormatter.format(item.totalPrice)}</td>
        </tr>
      `,
    )
    .join("");
}

function updateEstimate() {
  const result = calculateEstimate(readFormInput());

  if (!result.ok) {
    setOutputsPending(result.errors[0]);
    return;
  }

  notice.hidden = true;
  notice.textContent = "";
  renderOutputs(result);
  renderDetailRows(result.items);
}

function restoreDefaults() {
  for (const input of inputs) {
    input.value = defaultInputs[input.name];
  }

  updateEstimate();
}

for (const input of inputs) {
  input.addEventListener("input", updateEstimate);
}

resetButton.addEventListener("click", restoreDefaults);

updateEstimate();
