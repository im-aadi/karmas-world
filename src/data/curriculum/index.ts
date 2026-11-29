import type { Lesson } from '../courses'
import { beginnerCurriculum } from './beginnerCourses'
import { intermediateCurriculum } from './intermediateCourses'
import { advancedCurriculum } from './advancedCourses'
import { javaCurriculum } from './javaCourse'

export const fullCyberCurriculum: Record<string, Lesson[]> = {
  ...beginnerCurriculum,
  ...intermediateCurriculum,
  ...advancedCurriculum,
  ...javaCurriculum,
}
