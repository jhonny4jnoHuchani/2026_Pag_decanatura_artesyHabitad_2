export function TickerSection() {
  return (
    <div className="ticker" aria-label="Áreas del conocimiento">
      <div className="ticker-track">
        {Array.from({ length: 4 }, (_, index) => <span key={index}>ARQUITECTURA <b>*</b> ARTES <b>*</b> CIUDAD <b>*</b> TERRITORIO <b>*</b> INVESTIGACIÓN <b>*</b></span>)}
      </div>
    </div>
  );
}
