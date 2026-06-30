import React, { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  className = '',
  ...props
}) => {
  const baseStyle = 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold transition duration-200 cursor-pointer text-sm focus:outline-hidden focus:ring-2 focus:ring-[#256D5A]/20';
  const variants = {
    primary: 'bg-[#256D5A] hover:bg-[#1f5b4b] text-white shadow-sm',
    secondary: 'bg-[#F8F7F2] hover:bg-[#F1EEE5] text-[#1F2933] border border-[#D8D3C7]',
    danger: 'bg-[#DC2626] hover:bg-[#b91c1c] text-white shadow-sm',
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
