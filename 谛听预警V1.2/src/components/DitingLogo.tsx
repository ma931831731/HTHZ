import React from "react";

interface DitingLogoProps {
  className?: string;
  onClick?: () => void;
}

export const DitingLogo: React.FC<DitingLogoProps> = ({ className = "", onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`flex items-center shrink-0 select-none cursor-pointer group ${className}`}
      title="谛听预警 V8 · yuqing.cn"
    >
      <img
        src="/shujie-logo.svg"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "https://www.yuqing.cn/v8/assets/shujie-logo-R27zeqy0.svg";
        }}
        alt="谛听预警"
        className="h-[42px] w-auto object-contain transition-transform group-hover:scale-[1.02] duration-150"
      />
    </div>
  );
};
