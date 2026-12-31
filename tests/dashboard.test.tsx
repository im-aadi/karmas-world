import { describe, expect, it, beforeEach, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { getAllCourses } from '../src/data/courses'
import { StudentDashboard } from '../src/components/StudentDashboard'
import { saveLearningProgress, progressStorageKey } from '../src/data/progress'

const totalLessons = getAllCourses().reduce((sum, course) => sum + course.lessons.length, 0)

describe('learner dashboard', () => {
  beforeEach(() => window.localStorage.clear())

  it('reflects completed lessons when learning progress changes', async () => {
    const { container } = render(<StudentDashboard />)
    expect(container.querySelector('.summary-count')).toHaveTextContent(`0 / ${totalLessons} lessons`)

    saveLearningProgress({ foundations: [0, 1] })
    await waitFor(() => expect(container.querySelector('.summary-count')).toHaveTextContent(`2 / ${totalLessons} lessons`))
    expect(screen.getByText(`${Math.round(200 / totalLessons)}% complete`)).toBeInTheDocument()
    expect(window.localStorage.getItem(progressStorageKey)).toContain('foundations')
  })

  it('counts unique catalog lessons and awards Java only after its final lesson', async () => {
    const firstEleven = Array.from({ length: 11 }, (_, index) => index)
    saveLearningProgress({ 'course-java': [...firstEleven, 0, 12] })
    const { container } = render(<StudentDashboard />)
    expect(container.querySelector('.summary-count')).toHaveTextContent(`11 / ${totalLessons} lessons`)
    expect(screen.queryByText('Certificate unlocked')).not.toBeInTheDocument()

    saveLearningProgress({ 'course-java': [...firstEleven, 11] })
    await waitFor(() => expect(container.querySelector('.print-certificate')).toHaveTextContent('Java Masterclass'))
    expect(screen.getByText('Certificate unlocked')).toBeInTheDocument()
  })

  it('unlocks a printable completion record only after every course lesson is done', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<StudentDashboard displayName="Karma Learner" />)
    expect(screen.queryByRole('button', { name: /print earned certificates/i })).not.toBeInTheDocument()

    saveLearningProgress({ foundations: [0, 1, 2] })
    await waitFor(() => expect(screen.getByText('Certificate unlocked')).toBeInTheDocument())
    expect(screen.getByText('Karma Learner')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /print earned certificates/i }))
    expect(print).toHaveBeenCalledOnce()
    expect(document.body).toHaveClass('printing-certificate')
    window.dispatchEvent(new Event('afterprint'))
    expect(document.body).not.toHaveClass('printing-certificate')
    print.mockRestore()
  })
})
