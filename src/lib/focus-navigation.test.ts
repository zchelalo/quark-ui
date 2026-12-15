// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  focusOutside,
  getTabbableElements,
  isVisibleElement,
  wrapTabbableFocus,
} from '@/lib/focus-navigation'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('focus navigation', () => {
  it('orders positive tab indexes first and includes contenteditable editors', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <button id="normal">Normal</button>
      <div contenteditable="true" id="editor">Editor</div>
      <button hidden id="hidden">Hidden</button>
      <button disabled id="disabled">Disabled</button>
      <div id="negative" tabindex="-1">Negative</div>
      <button id="second" tabindex="2">Second</button>
      <button id="first" tabindex="1">First</button>
    `
    document.body.append(root)

    const ids = getTabbableElements(root).map((element) => element.id)
    expect(ids).toEqual(['first', 'second', 'normal', 'editor'])
  })

  it('excludes closed details content but keeps its summary visible', () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <button id="first">First</button>
      <details id="details">
        <summary id="summary">Advanced</summary>
        <button id="inside">Inside</button>
        <details id="nested-details">
          <summary id="nested-summary">Nested</summary>
          <button id="nested-inside">Nested inside</button>
        </details>
      </details>
      <button id="last">Last</button>
    `
    document.body.append(root)
    const details = root.querySelector('#details') as HTMLDetailsElement

    expect(getTabbableElements(root).map((element) => element.id)).toEqual([
      'first',
      'summary',
      'last',
    ])
    expect(isVisibleElement(details)).toBe(true)
    expect(isVisibleElement(root.querySelector('#inside') as HTMLElement)).toBe(
      false,
    )

    details.open = true
    expect(getTabbableElements(root).map((element) => element.id)).toEqual([
      'first',
      'summary',
      'inside',
      'nested-summary',
      'last',
    ])

    const nestedDetails = root.querySelector(
      '#nested-details',
    ) as HTMLDetailsElement
    nestedDetails.open = true
    expect(getTabbableElements(root).map((element) => element.id)).toEqual([
      'first',
      'summary',
      'inside',
      'nested-summary',
      'nested-inside',
      'last',
    ])
  })

  it('restores the anchor outside a native modal without rotating', () => {
    const anchor = document.createElement('button')
    const panel = document.createElement('div')
    const panelButton = document.createElement('button')
    panel.append(panelButton)
    document.body.append(anchor, panel)
    panelButton.focus()

    expect(focusOutside(anchor, panel, false)).toBe(false)
    expect(anchor).toHaveFocus()
  })

  it('wraps only at the edges of an explicit tabbable list', () => {
    const first = document.createElement('button')
    const last = document.createElement('button')
    document.body.append(first, last)

    last.focus()
    expect(wrapTabbableFocus([first, last], false)).toBe(true)
    expect(first).toHaveFocus()

    expect(wrapTabbableFocus([first, last], true)).toBe(true)
    expect(last).toHaveFocus()
  })

  it('does not consume a wrap when the target refuses focus', () => {
    const first = document.createElement('button')
    const disabled = document.createElement('button')
    disabled.disabled = true
    document.body.append(first, disabled)
    first.focus()

    expect(wrapTabbableFocus([first, disabled], true)).toBe(false)
    expect(first).toHaveFocus()

    expect(wrapTabbableFocus([first], true)).toBe(true)
    expect(wrapTabbableFocus([first], false)).toBe(true)
    expect(first).toHaveFocus()
  })
})
