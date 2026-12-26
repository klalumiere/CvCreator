import userEvent from '@testing-library/user-event'
import {act, render, screen, waitFor} from "@testing-library/react"
import {vi, type MockInstance} from 'vitest';
import React from 'react'
import * as AppModule from "./App"

const aTagInEnglish: AppModule.Tag = { value: "testComputerScience", label: "Computer Science" }
const anotherTagInEnglish: AppModule.Tag = { value: "testFood", label: "Food" }
const aTagInFrench: AppModule.Tag = { value: "testComputerScience", label: "Informatique" }
const anotherTagInFrench: AppModule.Tag = { value: "testFood", label: "Nourriture" }
const cvData = "SomeTestCvData"
const languageLabelEnglish = "english"
const languageLabelFrench = "french"

let aLanguageToLocalizedMenu: AppModule.LanguageToLocalizedMenu
let mockFetchCv: MockInstance
let mockFetchMenus: MockInstance

function getTestIdForLanguage(language: string): string {
  return `language-input-${aLanguageToLocalizedMenu[language].label}`
}

function getTestIdForTag(tagValue: string): string {
  return `tag-input-${tagValue}`
}


beforeEach(() => {
  aLanguageToLocalizedMenu = {}
  aLanguageToLocalizedMenu[languageLabelEnglish] = {
    default: false,
    label: "TestEnglish",
    languageLabel: "TestLanguage",
    tagsLabel: "TestSkills",
    tags: [aTagInEnglish, anotherTagInEnglish],
  }
  aLanguageToLocalizedMenu[languageLabelFrench] = {
    default: false,
    label: "TestFrancais",
    languageLabel: "TestLangue",
    tagsLabel: "TestCompentence",
    tags: [aTagInFrench, anotherTagInFrench],
  }

  AppModule.resetInitializedForTests()
  mockFetchCv = vi.spyOn(AppModule, 'fetchCv').mockImplementation(() => Promise.resolve(cvData) )
  mockFetchMenus = vi.spyOn(AppModule, 'fetchMenus').mockImplementation(() => Promise.resolve(aLanguageToLocalizedMenu))
  globalThis.fetch = vi.fn().mockImplementation(() =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({ }),
      text: async () => ({ }),
    } as Response)
  )
})

afterEach(() => {
  mockFetchCv.mockRestore()
  mockFetchMenus.mockRestore()
})

test('screen contains menu data', async () => {
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true
  render(<AppModule.App/>)
  expect(await screen.findByText(aLanguageToLocalizedMenu[languageLabelEnglish].tagsLabel)).toBeTruthy()
})

test('screen contains cv data', async () => {
  render(<AppModule.App/>)
  expect(await screen.findByText(cvData)).toBeTruthy()
})

test('given many languages in menu, only one of them is checked', async () => {
  render(<AppModule.App/>)

  const inputBoxEnglish = await screen.findByTestId(getTestIdForLanguage(languageLabelEnglish)) as HTMLInputElement
  const inputBoxFrench = await screen.findByTestId(getTestIdForLanguage(languageLabelFrench)) as HTMLInputElement
  expect(inputBoxEnglish.checked).not.toEqual(inputBoxFrench.checked)
})

test('given many languages in menu, default is checked', async () => {
  aLanguageToLocalizedMenu[languageLabelFrench].default = true

  render(<AppModule.App/>)

  const inputBoxFrench = await screen.findByTestId(getTestIdForLanguage(languageLabelFrench)) as HTMLInputElement
  await waitFor(() => expect(inputBoxFrench.checked).toEqual(true))
})

test('when changing languages, menu language changes', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)
  const inputBoxFrench = await screen.findByTestId(getTestIdForLanguage(languageLabelFrench)) as HTMLInputElement
  await user.click(inputBoxFrench)

  expect(await screen.findByText(aLanguageToLocalizedMenu[languageLabelFrench].tagsLabel)).toBeTruthy()
})

test('when changing languages, cv is fetched with proper language', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)
  const inputBoxFrench = await screen.findByTestId(getTestIdForLanguage(languageLabelFrench)) as HTMLInputElement
  await user.click(inputBoxFrench)

  const inputBoxEnglish = await screen.findByTestId(getTestIdForLanguage(languageLabelEnglish)) as HTMLInputElement
  expect(inputBoxEnglish.checked).toEqual(false)
  expect(inputBoxFrench.checked).toEqual(true)
  expect(mockFetchCv).toHaveBeenCalledWith(languageLabelFrench, expect.any(Set))
})

test('joinTags join tags with a coma', () => {
  const result = AppModule.joinTags(new Set(["super", "man"]))
  expect(result).toContain("super")
  expect(result).toContain("man")
  expect(result).toMatch(/\w+,\w+/i)
})

test('screen contains tags label', async () => {
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)

  expect(await screen.findByText(aTagInEnglish.label)).toBeTruthy()
  expect(await screen.findByText(anotherTagInEnglish.label)).toBeTruthy()
})

test('screen contains tags label for its language', async () => {
  aLanguageToLocalizedMenu[languageLabelFrench].default = true

  render(<AppModule.App/>)

  expect(await screen.findByText(aTagInFrench.label)).toBeTruthy()
  expect(await screen.findByText(anotherTagInFrench.label)).toBeTruthy()
})

test('every tag are checked by default', async () => {
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)

  const aTagCheckbox = await screen.findByTestId(getTestIdForTag(aTagInEnglish.value)) as HTMLInputElement
  const anotherTagCheckbox = await screen.findByTestId(getTestIdForTag(anotherTagInEnglish.value)) as HTMLInputElement
  expect(aTagCheckbox.checked).toEqual(true)
  expect(anotherTagCheckbox.checked).toEqual(true)
})

test('when changing tags, cv is fetched with proper tags', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)
  const aTagCheckbox = await screen.findByTestId(getTestIdForTag(aTagInEnglish.value)) as HTMLInputElement
  await user.click(aTagCheckbox)

  expect(aTagCheckbox.checked).toEqual(false)
  expect(mockFetchCv).toHaveBeenCalledWith(languageLabelEnglish, new Set([anotherTagInEnglish.value]))
})

test('when changing tags twice, cv is fetched with proper tags', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true

  render(<AppModule.App/>)
  const aTagCheckbox = await screen.findByTestId(getTestIdForTag(aTagInEnglish.value)) as HTMLInputElement
  await user.click(aTagCheckbox)
  await user.click(aTagCheckbox)

  const lastCallIndex = mockFetchCv.mock.calls.length // that's not a mistake: the parameter is not a zero-based index!
  expect(aTagCheckbox.checked).toEqual(true)
  expect(mockFetchCv).toHaveBeenNthCalledWith(lastCallIndex, languageLabelEnglish, new Set([aTagInEnglish.value, anotherTagInEnglish.value]))
})

test('theme toggle switches from the system theme and back, and remembers the choice', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('matchMedia', () => ({ matches: false })) // The system theme is light

  render(<AppModule.App/>)
  const toggle = await screen.findByRole("button", { name: "Toggle dark mode" })

  await user.click(toggle)
  expect(document.documentElement.dataset.theme).toEqual("dark")
  expect(localStorage.getItem("theme")).toEqual("dark")

  await user.click(toggle)
  expect(document.documentElement.dataset.theme).toEqual("light")
  expect(localStorage.getItem("theme")).toEqual("light")

  vi.unstubAllGlobals()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

test('page language and title follow the cv', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true
  mockFetchCv.mockResolvedValue("<h1>Alain Térieur</h1>")

  render(<AppModule.App/>)
  await waitFor(() => expect(document.title).toEqual("Alain Térieur - CV"))
  expect(document.documentElement.lang).toEqual("en")

  await user.click(await screen.findByTestId(getTestIdForLanguage(languageLabelFrench)))
  expect(document.documentElement.lang).toEqual("fr")
})

test('when menus cannot be fetched, an error is shown', async () => {
  mockFetchMenus.mockRejectedValue(new Error("arbitrary"))
  render(<AppModule.App/>)
  expect(await screen.findByRole("alert")).toBeTruthy()
})

test('when a cv cannot be fetched, an error replaces the cv until the next success', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true
  render(<AppModule.App/>)
  await screen.findByText(cvData)
  const aTagCheckbox = await screen.findByTestId(getTestIdForTag(aTagInEnglish.value))

  mockFetchCv.mockRejectedValueOnce(new Error("arbitrary"))
  await user.click(aTagCheckbox)
  expect(await screen.findByRole("alert")).toBeTruthy()
  expect(screen.queryByText(cvData)).toBeNull()

  await user.click(aTagCheckbox)
  expect(await screen.findByText(cvData)).toBeTruthy()
  expect(screen.queryByRole("alert")).toBeNull()
})

test('fetchCv rejects error responses', async () => {
  mockFetchCv.mockRestore()
  globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 400 } as Response)
  await expect(AppModule.fetchCv(languageLabelEnglish, new Set())).rejects.toThrow("400")
})

test('when responses arrive out of order, the latest request wins', async () => {
  const user = userEvent.setup()
  aLanguageToLocalizedMenu[languageLabelEnglish].default = true
  render(<AppModule.App/>)
  await screen.findByText(cvData)
  const aTagCheckbox = await screen.findByTestId(getTestIdForTag(aTagInEnglish.value))

  let resolveSlowRequest: (cv: string) => void = () => {}
  mockFetchCv.mockImplementationOnce(() => new Promise(resolve => { resolveSlowRequest = resolve }))
  mockFetchCv.mockImplementationOnce(() => Promise.resolve("LatestCv"))
  await user.click(aTagCheckbox)
  await user.click(aTagCheckbox)
  await screen.findByText("LatestCv")
  await act(async () => resolveSlowRequest("StaleCv"))

  expect(screen.queryByText("StaleCv")).toBeNull()
  expect(screen.getByText("LatestCv")).toBeTruthy()
})
