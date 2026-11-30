import Header from "../components/Header";
import NewPasswordForm from "../container/NewPasswordForm";

function Settings() {
  return (
    <div className="container">
      <Header />
      <main>
        <h1>Settings</h1>
      </main>
      <NewPasswordForm />
    </div>
  );
}

export default Settings;
