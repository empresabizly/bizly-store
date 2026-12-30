import { SectionType, StudioSection } from '../../types';
import Categories from './Categories';
import { Banner, Faq, Gallery, Info, Points, Story } from './Content';
import Hero from './Hero';
import Products from './Products';

const COMPONENTS: Record<SectionType, (p: { s: StudioSection }) => JSX.Element | null> = {
  portada: Hero,
  categorias: Categories,
  productos: Products,
  historia: Story,
  banner: Banner,
  puntos: Points,
  galeria: Gallery,
  preguntas: Faq,
  informacion: Info,
};

/** Dibuja una receta: el único lugar que convierte secciones guardadas en pantalla. */
export default function Sections({ sections }: { sections: StudioSection[] }) {
  return (
    <>
      {sections
        .filter((s) => !s.hidden)
        .map((s) => {
          const Section = COMPONENTS[s.type];
          return Section ? <Section key={s.id} s={s} /> : null;
        })}
    </>
  );
}
