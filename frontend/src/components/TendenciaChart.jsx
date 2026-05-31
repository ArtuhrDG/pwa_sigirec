import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function TendenciaChart({ tendencia, formatearMes, formatearMoneda }) {
  const chartData = tendencia.map(t => ({ ...t, mes: formatearMes(t.mes) }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="mes" />
        <YAxis />
        <Tooltip formatter={(v) => formatearMoneda(v)} />
        <Legend />
        <Line type="monotone" dataKey="ingresos" stroke="#3B82F6" strokeWidth={2} name="Ingresos" />
        <Line type="monotone" dataKey="gastos" stroke="#EF4444" strokeWidth={2} name="Gastos" />
        <Line type="monotone" dataKey="saldo" stroke="#10B981" strokeWidth={2} name="Saldo" />
      </LineChart>
    </ResponsiveContainer>
  );
}
