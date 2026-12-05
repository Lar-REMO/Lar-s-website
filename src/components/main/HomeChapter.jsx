import './HomeChapter.css'

export const HOME_CHAPTERS = {
  beginning: '01 / THE BEGINNING',
  exploration: '02 / THE EXPLORATION',
  chronicles: '03 / THE CHRONICLES',
  characters: '04 / FELLOW EXPLORERS',
  gallery: '05 / THE GALLERY',
  wishbox: '06 / THE WISHING BOX',
  behind: '07 / BEHIND THE SCENES',
}

export default function HomeChapter({ chapter, edge = false, as: Tag = 'span' }) {
  return <Tag className={edge ? 'home-chapter home-chapter--edge' : 'home-chapter'} data-home-chapter={chapter}>{HOME_CHAPTERS[chapter]}</Tag>
}
