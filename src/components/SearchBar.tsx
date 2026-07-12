import { Search } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label className="relative block">
      <span className="sr-only">ค้นหาสินค้า</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field pl-10"
        placeholder="ค้นหาสินค้า แบรนด์ หรือหมวดหมู่"
      />
    </label>
  );
}
