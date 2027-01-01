/** Decorative 3D resume. The header's pointer position tilts it through --rx and --ry. */
export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="float">
        <div className="tilt">
          <div className="page back two" />
          <div className="page back one" />
          <div className="page front">
            <b>Asha Rao</b>
            <em>Backend engineer</em>
            <i /><i className="short" />
            <p><span>Built payment APIs in Java</span></p>
            <i /><i className="short" />
            <p><span>Rewrote slow SQL queries</span></p>
            <i /><i className="short" />
            <p><span>Set up Grafana alerts</span></p>
            <i />
          </div>
          <div className="tag t1">Java <small>matched</small></div>
          <div className="tag t2">SQL <small>matched</small></div>
          <div className="tag t3 gap">Docker <small>missing</small></div>
          <div className="tag score">73%</div>
        </div>
      </div>
    </div>
  );
}
