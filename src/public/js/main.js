// Menyuda ochiq turgan sahifani belgilash
$(function () {
  $(".menu a").each(function () {
    if ($(this).attr("href") === window.location.pathname) {
      $(this).addClass("active");
    }
  });
});
