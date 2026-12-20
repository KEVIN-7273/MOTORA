const MIN_YEAR = 1950;
const MAX_YEAR = new Date().getFullYear() + 1;

const isValidYear = (value) => {
  const year = Number(value);
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
};

// Qo'shish formasi serverga yuborilishidan oldin tekshiriladi
function validateVehicleForm(form) {
  const brand = $(form).find(".vehicle-brand").val().trim();
  const model = $(form).find(".vehicle-model").val().trim();
  const year = $(form).find(".vehicle-year").val();

  if (!brand || !model || !year) {
    alert("Please insert all details!");
    return false;
  }
  if (!isValidYear(year)) {
    alert(`Year must be between ${MIN_YEAR} and ${MAX_YEAR}!`);
    return false;
  }
  return true;
}

$(function () {
  const fields = ["vehicleBrand", "vehicleModel", "vehicleYear"];
  const cell = (row, field) => row.find(`[data-field="${field}"]`);

  const setEditing = (row, editing) => {
    row.toggleClass("editing", editing);
    row.find(".edit-btn").prop("hidden", editing);
    row.find(".save-btn, .cancel-btn").prop("hidden", !editing);
  };

  // Jadvaldagi qiymatlarni ko'rsatadi (text() - HTML sifatida emas, xavfsiz)
  const showValues = (row, values) => {
    fields.forEach((field) => cell(row, field).text(values[field]));
    setEditing(row, false);
  };

  // Edit: qator o'z joyida inputlarga aylanadi
  $(".edit-btn").on("click", function () {
    const row = $(this).closest(".vehicle-row");
    const values = {};
    fields.forEach((field) => {
      values[field] = cell(row, field).text().trim();
      const input = $("<input>", {
        class: "cell-input",
        type: field === "vehicleYear" ? "number" : "text",
      }).val(values[field]);
      cell(row, field).empty().append(input);
    });
    row.data("original", values);
    setEditing(row, true);
    cell(row, "vehicleBrand").find("input").trigger("focus");
  });

  $(".cancel-btn").on("click", function () {
    const row = $(this).closest(".vehicle-row");
    showValues(row, row.data("original"));
  });

  $(".save-btn").on("click", async function () {
    const row = $(this).closest(".vehicle-row");
    const input = {};
    fields.forEach((field) => {
      input[field] = cell(row, field).find("input").val().trim();
    });

    if (!input.vehicleBrand || !input.vehicleModel || !input.vehicleYear) {
      return alert("Please insert all details!");
    }
    if (!isValidYear(input.vehicleYear)) {
      return alert(`Year must be between ${MIN_YEAR} and ${MAX_YEAR}!`);
    }

    row.addClass("saving");
    try {
      const response = await axios.post(`/admin/vehicle/${row.attr("id")}`, {
        ...input,
        vehicleYear: Number(input.vehicleYear),
      });
      const result = response.data?.data;
      if (!result) throw new Error("Update failed");
      showValues(row, result);
      row.addClass("saved");
      setTimeout(() => row.removeClass("saved"), 700);
    } catch (err) {
      alert("Vehicle update failed!");
      showValues(row, row.data("original")); // bazadagi haqiqiy qiymat qaytadi
    } finally {
      row.removeClass("saving");
    }
  });
});
