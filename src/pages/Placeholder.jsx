export default function Placeholder({ title, step }) {
  return (
    <div>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Coming in step {step}.</p>
    </div>
  )
}
