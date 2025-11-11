// --- Configuración Global ---
const N_POINTS = 100;
const TRUE_BETA_0 = 5;
const TRUE_BETA_1 = 2;
const ERROR_VOLATILITY = 3;

// --- Obtener elementos del DOM ---
const slider = document.getElementById('rho-slider');
const rhoValueDisplay = document.getElementById('rho-value');
const plotDiv = document.getElementById('plot3D');

// --- Función para generar datos (X, Y) ---
function generateData(rho) {
  let errors = [0];
  let data = []; 
  for (let i = 0; i < N_POINTS; i++) {
    let x = i;
    let u = (Math.random() - 0.5) * 2 * ERROR_VOLATILITY;
    let epsilon = rho * errors[i] + u;
    errors.push(epsilon);
    let y = TRUE_BETA_0 + TRUE_BETA_1 * x + epsilon;
    data.push([x, y]);
  }
  return data;
}

// --- Función principal de actualización ---
function updateSimulation(rho) {
  // 1. Generar datos y calcular MCO
  const data = generateData(rho);
  const ols = ss.linearRegression(data);
  const olsFunction = ss.linearRegressionLine(ols);

  // 2. Calcular Residuos
  let residuals = [];
  for (let i = 0; i < data.length; i++) {
    const x = data[i][0];
    const y = data[i][1];
    const y_hat = olsFunction(x);
    residuals.push(y - y_hat);
  }

  // 3. Preparar datos para el gráfico de puntos 3D
  // Ejes: X = e_i-1, Y = i, Z = e_i
  let x_points = []; // Residuo Lag (i-1) -> Eje X
  let y_points = []; // Residuo (i)      -> Eje Z
  let z_points = []; // Índice (i)         -> Eje Y

  for (let i = 1; i < residuals.length; i++) {
    x_points.push(residuals[i - 1]); // e_i-1
    y_points.push(residuals[i]);     // e_i
    z_points.push(i);                // i
  }

  // 4. Preparar datos para la superficie (Expectativa)
  const maxResidual = Math.max(...residuals.map(Math.abs)) || 5;
  const e_lag_values = Plotly.d3.range(-maxResidual, maxResidual, maxResidual / 10);
  const i_values = Plotly.d3.range(0, N_POINTS, N_POINTS / 10);

  let z_surface_data = [];
  for (let k = 0; k < i_values.length; k++) { // Iterar sobre 'i' (eje Y)
    let row = [];
    for (let j = 0; j < e_lag_values.length; j++) { // Iterar sobre 'e_lag' (eje X)
      // El valor esperado de e_i es rho * e_i-1
      row.push(rho * e_lag_values[j]); 
    }
    z_surface_data.push(row);
  }

  // 5. Definir las trazas (Traces)
  
  // Trazas de PUNTOS (Datos observados)
  // x -> x_points (e_i-1)
  // y -> z_points (i)
  // z -> y_points (e_i)
  const trace_points = {
    x: x_points,
    y: z_points, 
    z: y_points, 
    mode: 'markers',
    type: 'scatter3d',
    name: 'Residuos Observados',
    marker: {
      color: z_points, // Colorear por índice (eje Y)
      colorscale: 'Portland',
      size: 5,
      opacity: 0.8
    }
  };

  // Traza de SUPERFICIE (Expectativa)
  // La superficie se define en el plano X-Y (e_i-1, i)
  // y su altura Z es el valor esperado de e_i
  const trace_surface = {
    x: e_lag_values, // Eje X (e_i-1)
    y: i_values,     // Eje Y (i)
    z: z_surface_data, // Eje Z (e_i esperado)
    type: 'surface',
    name: 'Superficie de Expectativa E[e_i | e_i-1]',
    colorscale: 'Greys',
    opacity: 0.5,
    showscale: false
  };

  const layout = {
    title: 'Diagnóstico 3D de Residuos de MCO',
    scene: {
      // Los títulos de los ejes ahora coinciden con los datos
      xaxis: { title: 'Residuo Rezagado (e_i-1)' },
      yaxis: { title: 'Índice (i)' },
      zaxis: { title: 'Residuo Actual (e_i)' }
    },
    margin: { l: 0, r: 0, b: 0, t: 40 }
  };

  // 6. Dibujar el gráfico
  Plotly.newPlot(plotDiv, [trace_points, trace_surface], layout);
}

// --- Lógica de Inicio ---
function onSliderChange() {
  const rho = parseFloat(slider.value);
  rhoValueDisplay.textContent = rho.toFixed(2);
  updateSimulation(rho);
}

slider.addEventListener('input', onSliderChange);

// Generar la primera simulación al cargar la página
onSliderChange();