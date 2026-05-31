import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function DistribucionChart({ distData, colors, formatearMoneda }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={distData}
          dataKey="total"
          nameKey="nombre"
          cx="50%"
          cy="50%"
          outerRadius={80}
          label={({ nombre, percent }) => `${nombre} ${(percent * 100).toFixed(0)}%`}
        >
          {distData.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => formatearMoneda(v)} />
      </PieChart>
    </ResponsiveContainer>
  );
}
