import { vnd, buyNow, useStore } from '../store'

const SWATCH_PALETTES = [
  ['#1C2536', '#475569', '#D6D3D1'],
  ['#78350F', '#1E293B', '#E5E7EB'],
  ['#0F172A', '#334155', '#FCAF17'],
]

export function ProductCard({ p, compact = false }) {
  const role = useStore((s) => s.role)
  const available = p.status === 'còn hàng'
  const swatches = SWATCH_PALETTES[p.product_id % SWATCH_PALETTES.length]
  const hasRating = Number(p.review_count || 0) > 0

  return (
    <a href={'#/p/' + p.product_id} className="group block text-left">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-[#F4F5F7]">
        {p.image_url ? (
          <img
            src={p.image_url}
            alt={p.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
              available ? '' : 'opacity-60 grayscale-[35%]'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-5xl text-slate-400">
            <span>🛍️</span>
            <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {p.category_name || '2Hand'}
            </span>
          </div>
        )}

        {/* Top-right condition / stock badge (YODY -XX% badge position) */}
        {available ? (
          p.condition_note && (
            <span className="absolute top-2.5 right-2.5 rounded-sm bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
              Mới {p.condition_note}
            </span>
          )
        ) : (
          <span className="absolute top-2.5 right-2.5 rounded-sm bg-slate-800/90 px-2 py-0.5 text-[11px] font-bold text-white">
            Hết hàng
          </span>
        )}

        {/* Bottom slim promo / category strip (YODY bottom promo banner style) */}
        {!compact && available && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-r from-[#1C2536]/90 to-[#2f3d57]/90 px-2.5 py-1.5 text-[11px] font-semibold text-white">
            <span className="truncate capitalize">{p.category_name || 'Tuyển chọn'}</span>
            <span className="shrink-0 text-[#FCAF17]">★ 2Hand</span>
          </div>
        )}
      </div>

      {/* Price, 1-line clamped title, and minimalist indicators */}
      <div className="mt-2.5 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={`text-base font-extrabold ${available ? 'text-[#1C2536]' : 'text-slate-400'}`}>
            {vnd(p.price)}
          </p>
          {hasRating && (
            <span className="text-[11px] font-semibold text-amber-600">
              ★ {Number(p.avg_rating).toFixed(1)} ({p.review_count})
            </span>
          )}
        </div>

        <h3 className="line-clamp-1 text-sm font-medium text-slate-800 group-hover:text-[#1C2536]">
          {p.name}
        </h3>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {swatches.map((hex, i) => (
              <span
                key={hex}
                className={`inline-block h-4 w-4 rounded-full border border-white ${
                  i === 0 ? 'ring-1 ring-[#1C2536]' : 'ring-1 ring-slate-200'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="text-[11px] text-slate-400">{p.sku}</span>
        </div>

        {available && role !== 'admin' && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              buyNow(p.product_id)
            }}
            className="mt-2 w-full rounded-full bg-[#1C2536] py-2 text-xs font-bold text-white transition hover:bg-[#2f3d57]"
          >
            Mua hàng
          </button>
        )}
      </div>
    </a>
  )
}
