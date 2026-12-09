import {
  Banknote,
  Briefcase,
  Car,
  CircleDollarSign,
  CreditCard,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Plane,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react";
import { ACCOUNT_TYPE_OPTIONS } from "@/lib/master-presets";
import type { AccountType } from "@/types/api";

interface MasterIconProps {
  iconName?: string;
  fallbackType?: AccountType;
  className?: string;
}

export function MasterIcon({
  iconName,
  fallbackType,
  className = "h-4 w-4",
}: MasterIconProps) {
  let key = iconName || "";

  if (!key && fallbackType) {
    key =
      ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value === fallbackType)
        ?.defaultIcon ?? "wallet";
  }

  switch (key) {
    case "landmark":
      return <Landmark className={className} />;
    case "banknote":
      return <Banknote className={className} />;
    case "smartphone":
      return <Smartphone className={className} />;
    case "credit-card":
      return <CreditCard className={className} />;
    case "trending-up":
      return <TrendingUp className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "utensils":
      return <Utensils className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "car":
      return <Car className={className} />;
    case "home":
      return <Home className={className} />;
    case "zap":
      return <Zap className={className} />;
    case "heart-pulse":
      return <HeartPulse className={className} />;
    case "gamepad-2":
      return <Gamepad2 className={className} />;
    case "graduation-cap":
      return <GraduationCap className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "gift":
      return <Gift className={className} />;
    case "tag":
      return <Tag className={className} />;
    default:
      return <CircleDollarSign className={className} />;
  }
}
