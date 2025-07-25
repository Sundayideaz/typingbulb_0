import LoginForm from '../Auth/LoginForm';

export default function MobileLoginView() {
  return (
    <div className="flex flex-col h-screen items-center justify-center bg-white px-2">
      <h1 className="text-2xl font-bold mb-6">TypingBulb</h1>
      <div className="w-full max-w-xs">
        <LoginForm 
          onSwitchToRegister={() => {}} 
          onSwitchToForgotPassword={() => {}} 
        />
      </div>
    </div>
  );
}
