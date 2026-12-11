import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty } from '../common/UI.jsx';
const colors = ['#6393ff', '#f6b555', '#4ed7aa', '#8c9cbb', '#ae86fc', '#58bfea'];
const tooltip = { background: '#192338', border: '1px solid #31415e', borderRadius: 8, color: '#f4f7ff' };

export function Chart({ title, data, type = 'bar' }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  return <section className="panel chart-panel"><h2>{title}</h2>{!total ? <Empty title="No data yet"/> : <>
    <div className="chart" role="img" aria-label={title + ': ' + data.map(item => item.name + ' ' + item.count).join(', ')}><ResponsiveContainer width="100%" height="100%">
      {type === 'pie' ? <PieChart><Pie data={data} dataKey="count" nameKey="name" innerRadius={55} outerRadius={83} paddingAngle={2} stroke="none">
        {data.map((item, index) => <Cell key={item.id || item.name} fill={colors[index % colors.length]}/>)}
      </Pie><Tooltip contentStyle={tooltip} itemStyle={{ color: '#f4f7ff' }}/></PieChart>
      : type === 'line'
        ? <LineChart data={data}><CartesianGrid stroke="#243047" vertical={false}/><XAxis dataKey="name" tickFormatter={date => date.slice(5)} minTickGap={25} tick={{ fill: '#a9b7cf', fontSize: 11 }}/><YAxis allowDecimals={false} width={32} tick={{ fill: '#a9b7cf', fontSize: 11 }}/><Tooltip contentStyle={tooltip}/><Line type="monotone" dataKey="count" stroke="#7ba2ff" strokeWidth={2} dot={false}/></LineChart>
        : <BarChart data={data}><CartesianGrid stroke="#243047" vertical={false}/><XAxis dataKey="name" tick={{ fill: '#a9b7cf', fontSize: 11 }}/><YAxis allowDecimals={false} width={32} tick={{ fill: '#a9b7cf', fontSize: 11 }}/><Tooltip contentStyle={tooltip} cursor={{ fill: '#1b2740' }}/><Bar dataKey="count" fill="#5d89ff" radius={[5,5,0,0]} maxBarSize={45}/></BarChart>}
    </ResponsiveContainer></div>
    {type === 'pie' && <ul className="legend">{data.map((item, index) => <li key={item.name}><i style={{ background: colors[index % colors.length] }}/>{item.name}<b>{item.count}</b></li>)}</ul>}
  </>}</section>;
}
