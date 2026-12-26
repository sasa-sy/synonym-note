import {
  BookA,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudCheck,
  CloudOff,
  CloudUpload,
  Copy,
  LoaderCircle,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import type { SVGProps } from 'react'

const ICONS = {
  synonym: BookA,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  cloudOk: CloudCheck,
  cloudOff: CloudOff,
  cloudUp: CloudUpload,
  copy: Copy,
  loading: LoaderCircle,
  menu: Menu,
  edit: Pencil,
  add: Plus,
  refresh: RefreshCw,
  star: Star,
  trash: Trash2,
  close: X,
}
interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  name: keyof typeof ICONS
  size?: 's' | 'm' | 'l'
  label?: string
}

export function Icon({ name, size = 'm', label, style, ...rest }: IconProps) {
  const Glyph = ICONS[name]
  const px = `var(--icon-size-${size})`
  return (
    <Glyph
      strokeWidth={1.75}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      style={{ width: px, height: px, flexShrink: 0, ...style }}
      {...rest}
    />
  )
}
