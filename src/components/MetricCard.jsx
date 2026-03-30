export default function MetricCard({ label, value, unit }) {
  return (
    <div className="metricCard">
      <div className="metricLabel">{label}</div>
      <div className="metricValueRow">
        <div className="metricValue">{value}</div>
        {unit ? <div className="metricUnit">{unit}</div> : <div />}
      </div>
    </div>
  )
}

