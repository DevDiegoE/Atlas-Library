import type { FeaturedShelf, SubjectOption } from '@/domain/models/library'

export const catalogSubjects: SubjectOption[] = [
  { label: 'All subjects', value: 'all' },
  { label: 'Fiction', value: 'fiction' },
  { label: 'History', value: 'history' },
  { label: 'Fantasy', value: 'fantasy' },
  { label: 'Science Fiction', value: 'science_fiction' },
  { label: 'Philosophy', value: 'philosophy' },
  { label: 'Computer Science', value: 'computer_science' },
  { label: 'Poetry', value: 'poetry' },
]

export const featuredShelves: FeaturedShelf[] = [
  {
    id: 'shelf-fiction',
    title: 'Quiet Evenings, Big Stories',
    description: 'A warm shelf of fiction picks that feel right at home in an editorial library view.',
    subject: 'fiction',
  },
  {
    id: 'shelf-history',
    title: 'History With Weight',
    description: 'Context-rich history titles to make the catalog feel deeper than a generic search app.',
    subject: 'history',
  },
  {
    id: 'shelf-futures',
    title: 'Futures and Systems',
    description: 'Speculative and technical reads that push the academic tone closer to the capstone plan.',
    subject: 'science_fiction',
  },
]

export const homeSubjectLinks = [
  {
    label: 'Classic Fiction',
    href: '/catalog?q=classic%20fiction',
    blurb: 'Timeless literary masterpieces',
    count: '1,250 books',
    tone: 'primary',
  },
  {
    label: 'Romance',
    href: '/catalog?q=romance',
    blurb: 'Love stories that captivate',
    count: '890 books',
    tone: 'danger',
  },
  {
    label: 'Fantasy',
    href: '/catalog?subject=fantasy',
    blurb: 'Magical worlds await',
    count: '1,100 books',
    tone: 'accent',
  },
  {
    label: 'Dystopian',
    href: '/catalog?q=dystopian',
    blurb: 'Thought-provoking futures',
    count: '420 books',
    tone: 'muted',
  },
  {
    label: 'Psychological Fiction',
    href: '/catalog?q=psychological%20fiction',
    blurb: 'Explore the human mind',
    count: '680 books',
    tone: 'brass',
  },
  {
    label: 'Gothic Romance',
    href: '/catalog?q=gothic%20romance',
    blurb: 'Dark and mysterious tales',
    count: '340 books',
    tone: 'ink',
  },
]
