console.log("Products frontend javascript file");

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
