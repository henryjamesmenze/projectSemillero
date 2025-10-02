import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Upload, AlertCircle } from 'lucide-react';
import Papa from 'papaparse';

export default function TempTimeGraph() {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  const parseTimeToSeconds = (timeStr) => {
    // Formato esperado: MM:SS,MS o MM:SS.MS
    const cleaned = timeStr.trim().replace(',', '.');
    const parts = cleaned.split(':');
    
    if (parts.length === 2) {
      const minutes = parseFloat(parts[0]);
      const seconds = parseFloat(parts[1]);
      return minutes * 60 + seconds;
    }
    return 0;
  };

  const formatTimeForDisplay = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1);
    return `${mins}:${secs.padStart(4, '0')}`;
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setError('');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const processedData = results.data
            .map((row) => {
              const timeKey = Object.keys(row).find(k => k.toLowerCase().includes('time'));
              const tempKey = Object.keys(row).find(k => k.toLowerCase().includes('temp'));
              
              if (!timeKey || !tempKey) return null;
              
              const timeInSeconds = parseTimeToSeconds(row[timeKey]);
              const temp = parseFloat(row[tempKey]);
              
              if (isNaN(timeInSeconds) || isNaN(temp)) return null;
              
              return {
                timeSeconds: timeInSeconds,
                timeDisplay: row[timeKey].trim(),
                temp: temp
              };
            })
            .filter(item => item !== null)
            .sort((a, b) => a.timeSeconds - b.timeSeconds);

          if (processedData.length === 0) {
            setError('No se pudieron procesar los datos. Verifica el formato del CSV.');
            return;
          }

          setData(processedData);
        } catch (err) {
          setError('Error al procesar el archivo: ' + err.message);
        }
      },
      error: (err) => {
        setError('Error al leer el archivo: ' + err.message);
      }
    });
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
          <p className="font-semibold">Tiempo: {payload[0].payload.timeDisplay}</p>
          <p className="text-blue-600">Temperatura: {payload[0].value.toFixed(2)}°C</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Análisis de Temperatura vs Tiempo
          </h1>
          <p className="text-gray-600 mb-6">
            Sube tu archivo CSV con datos de tiempo y temperatura
          </p>

          <div className="mb-6">
            <label className="flex items-center justify-center w-full px-4 py-6 bg-blue-50 text-blue-600 rounded-lg border-2 border-blue-300 border-dashed cursor-pointer hover:bg-blue-100 transition">
              <Upload className="mr-2" size={24} />
              <span className="text-lg font-medium">
                {fileName || 'Seleccionar archivo CSV'}
              </span>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-300 rounded-lg p-4 mb-6 flex items-start">
              <AlertCircle className="text-red-600 mr-2 flex-shrink-0" size={20} />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {data.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-gray-700 mb-2">Resumen de datos:</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Puntos de datos</p>
                  <p className="text-xl font-bold text-blue-600">{data.length}</p>
                </div>
                <div>
                  <p className="text-gray-600">Temp. mínima</p>
                  <p className="text-xl font-bold text-blue-600">
                    {Math.min(...data.map(d => d.temp)).toFixed(1)}°C
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Temp. máxima</p>
                  <p className="text-xl font-bold text-red-600">
                    {Math.max(...data.map(d => d.temp)).toFixed(1)}°C
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {data.length > 0 && (
          <div className="bg-white rounded-lg shadow-xl p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Gráfica de Temperatura
            </h2>
            <ResponsiveContainer width="100%" height={500}>
              <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="timeDisplay"
                  label={{ value: 'Tiempo (MM:SS)', position: 'insideBottom', offset: -5 }}
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  label={{ value: 'Temperatura (°C)', angle: -90, position: 'insideLeft' }}
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="temp" 
                  stroke="#2563eb" 
                  strokeWidth={2}
                  dot={{ fill: '#2563eb', r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Temperatura (°C)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {data.length === 0 && !error && (
          <div className="bg-white rounded-lg shadow-xl p-12 text-center">
            <Upload className="mx-auto mb-4 text-gray-400" size={64} />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No hay datos para mostrar
            </h3>
            <p className="text-gray-500">
              Sube un archivo CSV para comenzar el análisis
            </p>
          </div>
        )}
      </div>
      <p>Derechos Reservados Henry y grupo de semillero</p>
    </div>
  );
}