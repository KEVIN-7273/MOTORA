console.log("Signup frontend javascript file");

$(function () {
  const preview = $(".image-preview");
  const frame = $(".upload-img-frame");

  const resetPreview = () => {
    frame.attr("src", "").prop("hidden", true);
    preview.removeClass("success");
  };

  // Rasm tanlanganda turi tekshiriladi va darhol ko'rsatiladi
  $(".member-image").on("change", function () {
    const uploadFile = this.files[0];
    if (!uploadFile) return resetPreview();

    const validImageTypes = ["image/jpg", "image/jpeg", "image/png"];
    if (!validImageTypes.includes(uploadFile.type)) {
      alert("Please insert only jpeg, jpg and png!");
      $(this).val(""); // noto'g'ri fayl maydondan olib tashlanadi
      return resetPreview();
    }

    frame.attr("src", URL.createObjectURL(uploadFile)).prop("hidden", false);
    preview.addClass("success");
  });
});

// Forma serverga yuborilishidan oldin brauzerda tekshiriladi
function validateSignupForm() {
  const memberNick = $(".member-nick").val().trim();
  const memberPhone = $(".member-phone").val().trim();
  const memberPassword = $(".member-password").val();
  const confirmPassword = $(".confirm-password").val();

  if (
    memberNick === "" ||
    memberPhone === "" ||
    memberPassword === "" ||
    confirmPassword === ""
  ) {
    alert("Please insert all required inputs");
    return false;
  }

  if (memberPassword !== confirmPassword) {
    alert("Password differs, please check!");
    return false;
  }

  const memberImage = $(".member-image").get(0).files[0];
  if (!memberImage) {
    alert("Please insert profile image!");
    return false;
  }
}
