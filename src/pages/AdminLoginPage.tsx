import Header from "../components/Header";
import LoginForm from "../components/LoginForm";

export default function AdminLoginPage() {
  return (
    <>
      <Header />
      <main className="container-page flex min-h-[calc(100vh-4rem)] items-center py-10">
        <LoginForm />
      </main>
    </>
  );
}
