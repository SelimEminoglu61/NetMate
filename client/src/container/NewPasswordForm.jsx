import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

function NewPasswordForm() {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    setErrors("");

    if (
      formData.oldPassword.trim() === "" ||
      formData.newPassword.trim() === "" ||
      formData.confirmPassword.trim() === ""
    ) {
      setErrors("Lütfen tüm alanları doldurun.");
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setErrors("Yeni şifre ve onay şifresi eşleşmiyor.");
      return;
    }

    if (formData.oldPassword === formData.newPassword) {
      setErrors("Yeni şifre, mevcut şifre ile aynı olamaz.");
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setErrors("Kullanıcı doğrulaması başarısız. Lütfen tekrar giriş yapın.");
      navigate("/login", { replace: true });
      return;
    }
    setIsSaving(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/users/me/password",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            oldPassword: formData.oldPassword,
            newPassword: formData.newPassword,
          }),
        },
      );
      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (response.status === 403) {
        setErrors("Mevcut şifre yanlış.");
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setErrors(data.message || "Şifre güncellenirken bir hata oluştu.");
        return;
      }
      toast.success("Şifre başarıyla güncellendi.");
      setFormData({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      sessionStorage.removeItem("token");
      navigate("/login", { replace: true });
    } catch {
      setErrors("Şifre güncellenirken bir hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="authForm" onSubmit={handleSubmit} noValidate>
      <h2>Change Password</h2>
      <div>
        <label htmlFor="oldPassword">Current Password:</label>
        <input
          type="password"
          id="oldPassword"
          name="oldPassword"
          autoComplete="current-password"
          value={formData.oldPassword}
          onChange={handleChange}
        />
      </div>
      <div>
        <label htmlFor="newPassword">New Password:</label>
        <input
          type="password"
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          value={formData.newPassword}
          onChange={handleChange}
        />
      </div>
      <div>
        <label htmlFor="confirmPassword">Confirm New Password:</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          value={formData.confirmPassword}
          onChange={handleChange}
        />
      </div>
      {errors && (
        <p className="formError" role="alert">
          {errors}
        </p>
      )}
      <button type="submit" disabled={isSaving}>
        {isSaving ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}

export default NewPasswordForm;
