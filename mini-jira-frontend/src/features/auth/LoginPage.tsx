// src/features/auth/LoginPage.tsx

export function LoginPage() {
  function handleLogin() {
    // Redirige al endpoint del API que devuelve la URL de autorización OAuth
    window.location.href = `${import.meta.env.VITE_API_BASE_URL as string}/auth/login`;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-8">
        <h1 className="text-4xl font-semibold tracking-tight text-on-surface">Mini Jira</h1>
        <button
          onClick={handleLogin}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-on-primary shadow-sm hover:bg-primary-dim transition-colors"
        >
          Iniciar sesión con cuenta corporativa
        </button>
      </div>
    </div>
  );
}
