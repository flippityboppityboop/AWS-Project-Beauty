const AWS_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'af-south-1',
  'ap-east-1',
  'ap-south-1',
  'ap-south-2',
  'ap-southeast-1',
  'ap-southeast-2',
  'ap-southeast-3',
  'ap-northeast-1',
  'ap-northeast-2',
  'ap-northeast-3',
  'ca-central-1',
  'ca-west-1',
  'eu-central-1',
  'eu-central-2',
  'eu-west-1',
  'eu-west-2',
  'eu-west-3',
  'eu-south-1',
  'eu-south-2',
  'eu-north-1',
  'il-central-1',
  'me-south-1',
  'me-central-1',
  'sa-east-1',
  'us-gov-east-1',
  'us-gov-west-1',
]

export default function RegionSelector({ selected, onChange }) {
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <label className="text-xs text-slate-400 whitespace-nowrap">Region:</label>
      <select
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        className="bg-slate-700 border border-slate-600 text-slate-100 text-sm rounded-md px-2 py-1.5
          focus:outline-none focus:border-blue-500 cursor-pointer"
      >
        {AWS_REGIONS.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
    </div>
  )
}
