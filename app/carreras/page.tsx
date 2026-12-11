'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import PageHero from '@/components/page-hero';
import CarrerasSection from '@/components/carreras-section';

export default function CarrerasPage() {
  const [colors, setColors] = useState({
    primario: '#a34b38',
    secundario: '#d2a66d',
    terciario: '#27241f',
  });

  useEffect(() => {
    let mounted = true;
    api.institution
      .getCurrentPrincipal()
      .then((instData) => {
        if (mounted && instData.colorinstitucion?.[0]) {
          const c = instData.colorinstitucion[0];
          setColors({
            primario: c.color_primario,
            secundario: c.color_secundario,
            terciario: c.color_terciario,
          });
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="careers-page">
      <PageHero title="Carreras del Área" breadcrumb="Carreras" colors={colors} />
      <CarrerasSection mode="full" />
    </div>
  );
}
