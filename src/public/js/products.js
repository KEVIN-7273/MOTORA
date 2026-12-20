$(function () {
  // "+ Add product" formani ochadi, "Cancel" yopadi
  $("#process-btn").on("click", () => {
    $("#product-form").slideDown(400);
    $("#process-btn").hide();
  });

  $("#cancel-btn").on("click", () => {
    $("#product-form").slideUp(200);
    $("#process-btn").show();
  });

  // Mashina tanlash: qidiruv va tanlanganlar soni (forma va oynada bir xil ishlaydi)
  const updateCount = (field) => {
    const count = field.find(".vehicle-check:checked").length;
    field
      .find(".vehicle-count")
      .text(count ? `${count} selected` : "0 selected · none = universal");
  };

  $(".vehicle-search").on("input", function () {
    const field = $(this).closest(".vehicle-field");
    const query = $(this).val().trim().toLowerCase();
    field.find(".vehicle-option").each(function () {
      $(this).toggle($(this).data("search").includes(query));
    });
    field.find(".vehicle-group").each(function () {
      $(this).toggle($(this).find(".vehicle-option:visible").length > 0);
    });
  });

  $(".vehicle-check").on("change", function () {
    updateCount($(this).closest(".vehicle-field"));
  });

  // Jadvaldagi mashina belgilari (text() - HTML sifatida emas, xavfsiz)
  const renderChips = (cell, labels) => {
    const chips = cell.find(".vchips").empty();
    if (!labels.length) {
      chips.append($("<span>", { class: "vchip vchip-muted", text: "Universal" }));
    }
    labels.slice(0, 2).forEach((label) => {
      chips.append($("<span>", { class: "vchip", text: label }));
    });
    if (labels.length > 2) {
      chips.append($("<span>", { class: "vchip vchip-more", text: `+${labels.length - 2}` }));
    }
  };

  // Jadvaldagi "Edit": shu mahsulotning mashinalarini oynada tahrirlash
  const dialog = $("#vehicle-dialog");
  let editingButton = null;

  $(".vehicle-edit-btn").on("click", function () {
    editingButton = $(this);
    const selected = String(editingButton.data("vehicles") || "")
      .split(",")
      .filter(Boolean);
    dialog.find(".vehicle-check").each(function () {
      this.checked = selected.includes(this.value);
    });
    dialog.find(".vehicle-search").val("").trigger("input");
    dialog
      .find(".vehicle-dialog-product")
      .text(editingButton.closest("tr").find(".cell-title").text());
    updateCount(dialog.find(".vehicle-field"));
    dialog.get(0).showModal();
  });

  $("#vehicle-cancel-btn").on("click", () => dialog.get(0).close());

  $("#vehicle-save-btn").on("click", async function () {
    const checked = dialog.find(".vehicle-check:checked");
    const ids = checked.map((i, el) => el.value).get();
    const labels = checked.map((i, el) => $(el).data("label")).get();
    const saveBtn = $(this).prop("disabled", true);
    try {
      const response = await axios.post(
        `/admin/product/${editingButton.data("id")}`,
        { productVehicles: ids },
      );
      if (!response.data?.data) throw new Error("Update failed");
      editingButton.data("vehicles", ids.join(","));
      renderChips(editingButton.closest(".vehicle-cell"), labels);
      dialog.get(0).close();
    } catch (err) {
      alert("Product update failed!"); // jadvalda eski holat qoladi
    } finally {
      saveBtn.prop("disabled", false);
    }
  });

  // Jadvaldagi status: eski qiymat eslab qolinadi (xato bo'lsa qaytarish uchun)
  $(".status-select").each(function () {
    $(this).data("prev", $(this).val());
  });

  $(".status-select").on("change", async function () {
    const select = $(this);
    const id = this.id;
    const prev = select.data("prev");
    const productStatus = select.val();

    if (
      productStatus === "DELETE" &&
      !confirm("Do you want to delete this product?")
    ) {
      select.val(prev);
      return;
    }

    select.prop("disabled", true).addClass("saving");
    try {
      const response = await axios.post(`/admin/product/${id}`, {
        productStatus: productStatus,
      });
      if (!response.data?.data) throw new Error("Update failed");

      select
        .removeClass(`status-${prev.toLowerCase()}`)
        .addClass(`status-${productStatus.toLowerCase()} saved`)
        .data("prev", productStatus);
      setTimeout(() => select.removeClass("saved"), 700);
    } catch (err) {
      alert("Product update failed!");
      select.val(prev); // ekranda bazadagi haqiqiy qiymat qoladi
    } finally {
      select.prop("disabled", false).removeClass("saving").blur();
    }
  });
});

// Forma serverga yuborilishidan oldin tekshiriladi
function validateForm() {
  const form = $("#product-form");
  const required = [
    ".product-name",
    ".product-brand",
    ".product-part-number",
    ".product-category",
    ".product-price",
    ".product-left-count",
    ".product-status",
  ];
  const isEmpty = required.some((cls) => !String(form.find(cls).val() ?? "").trim());

  if (isEmpty) {
    alert("Please insert all details!");
    return false;
  }

  if (!form.find(".image-1").get(0).files[0]) {
    alert("Please insert main image!");
    return false;
  }
  return true;
}

// Tanlangan rasm turi tekshiriladi va o'z joyida ko'rsatiladi
function previewFileHandler(input, order) {
  const file = input.files[0];
  const slot = $(input).closest(".img-slot");
  const frame = $(`#image-section-${order}`);

  const reset = () => {
    frame.attr("src", "").prop("hidden", true);
    slot.removeClass("success");
  };
  if (!file) return reset();

  const validImageTypes = ["image/jpg", "image/jpeg", "image/png"];
  if (!validImageTypes.includes(file.type)) {
    alert("Please insert only jpeg, jpg and png!");
    $(input).val("");
    return reset();
  }

  const reader = new FileReader();
  reader.onload = function () {
    frame.attr("src", reader.result).prop("hidden", false);
    slot.addClass("success");
  };
  reader.readAsDataURL(file);
}
