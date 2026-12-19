console.log("Users frontend javascript file");

$(function () {
  // Har bir foydalanuvchining joriy statusi eslab qolinadi (xato bo'lsa qaytarish uchun)
  $(".member-status").each(function () {
    $(this).data("prev", $(this).val());
  });

  const confirmText = {
    BLOCK: "Do you want to block this user?",
    DELETE: "Do you want to delete this user?",
  };

  $(".member-status").on("change", async function () {
    const select = $(this);
    const id = this.id;
    const prev = select.data("prev");
    const memberStatus = select.val();

    if (confirmText[memberStatus] && !confirm(confirmText[memberStatus])) {
      select.val(prev);
      return;
    }

    select.prop("disabled", true).addClass("saving");
    try {
      const response = await axios.post("/admin/user/edit", {
        _id: id,
        memberStatus: memberStatus,
      });
      if (!response.data?.data) throw new Error("Update failed");

      select
        .removeClass(`status-${prev.toLowerCase()}`)
        .addClass(`status-${memberStatus.toLowerCase()} saved`)
        .data("prev", memberStatus);
      setTimeout(() => select.removeClass("saved"), 700);
    } catch (err) {
      alert("User update failed!");
      select.val(prev); // ekranda bazadagi haqiqiy qiymat qoladi
    } finally {
      select.prop("disabled", false).removeClass("saving").blur();
    }
  });
});
