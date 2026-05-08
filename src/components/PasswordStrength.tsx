interface Props {
  password: string;
}

export default function PasswordStrength({ password }: Props) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const allPassed = passedCount === 5;

  const barColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-lime-500",
    "bg-green-500",
  ];

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded ${
              i < passedCount ? barColors[passedCount - 1] : "bg-gray-600"
            }`}
          />
        ))}
      </div>
      <div className="text-xs space-y-0.5">
        <CheckItem label="至少 8 个字符" passed={checks.length} />
        <CheckItem label="包含大写字母" passed={checks.upper} />
        <CheckItem label="包含小写字母" passed={checks.lower} />
        <CheckItem label="包含数字" passed={checks.digit} />
        <CheckItem label="包含特殊字符" passed={checks.special} />
      </div>
    </div>
  );
}

function CheckItem({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div className="flex items-center gap-1">
      <span className={passed ? "text-green-400" : "text-gray-500"}>
        {passed ? "✓" : "○"}
      </span>
      <span className={passed ? "text-green-400" : "text-gray-500"}>
        {label}
      </span>
    </div>
  );
}
