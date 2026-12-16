import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

// Petit composant qui affiche un graphique Chart.js (barres ou ligne)
export default function GraphiqueChart({ titre, type = 'bar', labels = [], datasets = [] }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || labels.length === 0) {
      return;
    }

    // On ajoute les couleurs BIXI simples aux barres ou a la ligne
    const jeuxDeDonnees = datasets.map((serie) => ({
      ...serie,
      backgroundColor:
        type === 'line' ? 'rgba(200, 16, 46, 0.15)' : 'rgba(200, 16, 46, 0.8)',
      borderColor: '#c8102e',
      borderWidth: 2,
      tension: 0.25,
    }));

    const graphique = new Chart(canvasRef.current, {
      type,
      data: {
        labels,
        datasets: jeuxDeDonnees,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
          },
        },
      },
    });

    // On detruit l'ancien graphique avant d'en dessiner un nouveau
    return () => {
      graphique.destroy();
    };
  }, [type, labels, datasets]);

  return (
    <div className="chart-card">
      <h3>{titre}</h3>
      {labels.length === 0 ? (
        <p className="etat-vide">Aucune donnée disponible pour ce graphique.</p>
      ) : (
        <div className="chart-box">
          <canvas ref={canvasRef} />
        </div>
      )}
    </div>
  );
}
