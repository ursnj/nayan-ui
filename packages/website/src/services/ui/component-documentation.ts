import type { componentReferences, legacyComponentAlternatives } from './component-reference';

type ComponentSlug = (typeof componentReferences)[number]['slug'];
type ComponentGuide = readonly [useCase: string, implementation: string, related: readonly ComponentSlug[]];

export const componentDocumentation = {
  'action-item': [
    'Use NActionItem for rows in a settings screen, a file browser, or a list of shortcuts. The name identifies what happens when the row is pressed, while the description can show the current setting or give enough context to choose between similar actions.',
    'Use onPress for the row action and showArrow when the row opens another screen. A disabled row can remain visible when its availability depends on another setting. Keep the title a short action or destination, and give the row a single action so tap behavior stays clear.',
    ['menu-item', 'press']
  ],
  accordion: [
    'Use NAccordion for a set of questions, grouped preferences, or details that readers may open independently. Each item has a visible trigger and a content panel, so a screen with several sections can stay compact while preserving its reading order.',
    'Use single expansion when opening another item should close the first, or multiple expansion for comparing panels. Give each item a stable identifier and use expanded with onExpandedChange when another part of the screen controls the open sections. Keep focusable controls inside the content panel.',
    ['tabs', 'drawer']
  ],
  alert: [
    'Use NAlert for a message that should remain visible alongside the affected content. A failed upload, missing permission, or completed save can each have a short title and a description that explains the next step.',
    'Set the message type to match its meaning and use text to communicate that meaning regardless of color. Put a recovery action in actions when the user can resolve the issue from the alert. Supply onClose for dismissible messages whose information remains available elsewhere.',
    ['toast', 'confirm-alert']
  ],
  badge: [
    'Use NBadge beside a title or list item for compact status such as Draft, Ready, or Archived. A badge is useful when several entries share the same information layout and their state needs to be scannable at a glance.',
    'Keep the badge text short and use a consistent color and variant for the same status throughout the app. Include the state name even when its color is meaningful. Use NChip for a compact category label and NAlert when a state needs explanation or a recovery action.',
    ['chip', 'alert']
  ],
  blur: [
    'Use NBlur when an overlay should retain visual context from the screen behind it, such as a modal over a photo or a floating reading panel. The foreground still needs a stable surface and sufficient contrast across both busy and plain backdrops.',
    'Check the effect on each target platform and test it with moving content. On Android, a native source view can be used for sampling where the UI needs a specific backdrop. Keep the blur region bounded and provide a readable surface color for the overlay content.',
    ['dialog', 'sheet']
  ],
  button: [
    'Use NButton for a clearly named action such as Save changes or Add recipient. Put the action in the label and use an icon to reinforce it. Keep buttons with destructive or irreversible effects separate from the ordinary primary action.',
    'Set isLoading while an asynchronous operation is in progress, and use loadingText to explain the waiting state. Surface a failure near the button so the same action can be retried. Use disabled when a prerequisite is missing, with nearby text that explains how to satisfy it.',
    ['button-group', 'confirm-alert']
  ],
  'button-group': [
    'Use NButtonGroup when several related choices should be visible together, such as Week, Month, and Year in a report. Short labels make the choices easy to compare without opening a menu.',
    'Use a stable key for every option and keep the current value in application state when it also determines data or filters elsewhere. Supply a group label that identifies the question the choices answer. For a long or frequently changing option list, use a select field.',
    ['select', 'tabs']
  ],
  card: [
    'Use NCard to group a summary, list preview, or form subsection into one visual surface. Arrange the heading, explanation, and actions inside the same card when they all describe the same item or decision.',
    'Choose padding and spacing through the card className and use theme tokens for its surface and border. Keep independently actionable controls clearly identifiable. When the whole card leads to one destination, use a named link or press target with an accessible label.',
    ['view', 'press']
  ],
  carousel: [
    'Use NCarousel for a short sequence of related pages, such as screenshots or onboarding steps. Keep each slide independently understandable and give the viewport a defined size so content stays stable as the selected page changes.',
    'Set defaultValue for local paging or value and onValueChange when another control tracks the page. Turn on indicators where people need to understand their position in the sequence. If you use autoPlay, keep important text available for readers who need more time.',
    ['scroll-view', 'tabs']
  ],
  chart: [
    'Use NChart for a dashboard, a report, or any screen where the shape of numeric data matters. Choose a line for an ordered trend, a bar for a category comparison, and a distribution plot for the spread of a sample. The chart catalog shows the inputs and tradeoffs for each type.',
    'Import NChart and the NChartData and NChartConfig types to type your data outside JSX. Set config.type and use the matching tuple, series, or grid structure. Host the chart inside an engine surface and give it a descriptive accessibilityLabel with the units or main finding.',
    ['theme', 'page']
  ],
  checkbox: [
    'Use NCheck for an independent choice, such as including attachments or accepting terms. Several checkboxes can be selected together, which makes them appropriate for sets of options that do not exclude each other.',
    'Use checked and onChange when the selection belongs to application state, or defaultChecked for local state. Give each checkbox a visible label and a stable id when the form needs to identify individual options. Preserve the checked value when an option is temporarily disabled.',
    ['radio-group', 'switch']
  ],
  chip: [
    'Use NChip to show a short category, filter value, or other label that fits alongside related chips. A wrap layout works well for small sets such as topics or data filters because each item can be read independently.',
    'Keep chip text brief and use theme colors consistently across categories. If a chip represents a filter that can be activated or removed, provide a clearly named press target for the action. Use a badge for status and a toggle button for persistent selection.',
    ['badge', 'toggle-button']
  ],
  code: [
    'Use NCode for a command, API name, or short configuration fragment inside an explanation. Its monospace style separates a literal value that can be copied from the surrounding prose.',
    'Pass the literal through code or children and check long paths and identifiers on narrow screens. Use a block example or Markdown for multiline listings that need more room. Give shell commands enough context for readers to know which directory or environment they belong to.',
    ['text', 'markdown-view']
  ],
  confetti: [
    'Use NConfetti for milestones such as completing a setup flow or reaching a goal. A short celebration works best after the result is visible and the user can see what changed.',
    'Keep the success message and any next action available independently of animation. Test the effect on a small screen and consider reduced-motion preferences before triggering it. An NAlert or NToast can deliver the same confirmation through text when the action is routine.',
    ['animation-view', 'toast']
  ],
  'confirm-alert': [
    'Use NConfirm before an action with a significant consequence, such as deleting a saved item. Name the object and explain the outcome in the description so the user can make an informed choice before proceeding.',
    'Use distinct confirmText and cancelText and handle the result through onResult. Keep the action in the confirmation handler so opening or dismissing the alert never performs it. Use NDialog when the user needs to complete a form or review more context before deciding.',
    ['alert', 'dialog']
  ],
  'date-picker': [
    'Use NDatePicker for a single calendar date such as an appointment, birthday, or report day. Give the field a visible label and use bounds when the workflow only accepts a defined date range.',
    'Use minimumDate and maximumDate to present the valid dates, then enforce the same rules with the submitted form. Use value with onChange when the choice controls other fields. Explain any eligibility rule in helper text before the user opens the picker.',
    ['input', 'required']
  ],
  dialog: [
    'Use NDialog for a task that needs a focused surface, such as renaming a file or editing a short form. The title should describe that task, and the dialog should give the user an obvious way to complete or dismiss it.',
    'Keep isOpen and onOpenChange in sync when a parent manages the dialog. Use maxWidth to give desktop content an appropriate reading width and check the layout with the software keyboard open. Use a sheet when the content benefits from an edge-aligned presentation.',
    ['sheet', 'confirm-alert']
  ],
  divider: [
    'Use NDivider between portions of a layout that need visible separation, such as groups of settings or columns in a toolbar. A divider can accompany a section heading when the groups also need a name.',
    'Choose the orientation based on the direction of the surrounding layout, and use theme borders that remain visible in light and dark modes. Keep space around the divider so it reads as a boundary. Headings carry the structure for readers who navigate by text.',
    ['view', 'card']
  ],
  drawer: [
    'Use NDrawer for navigation or an auxiliary panel that opens from the edge of the screen. It works well when the main screen should stay in place while users switch destinations or inspect related controls.',
    'Give panel destinations clear labels and provide a close action inside the drawer. A descendant can use useNDrawer to close the panel after a selection. Choose NSheet for modal content tied to a single task, especially when users need a bottom panel with snap points.',
    ['use-drawer', 'sheet']
  ],
  'empty-state': [
    'Use NEmptyState when a collection has no items or a search returns no matches. The copy should identify what is empty and explain what the user can do, such as adding an item, clearing filters, or trying another query.',
    'Use the actions area for the most relevant recovery path. Keep loading, failure, and an empty result as distinct application states, since each calls for different guidance. For a virtualized list, supply an empty-state component through its empty component slot.',
    ['list', 'loading']
  ],
  icon: [
    'Use NIcon for a named symbol inside an engine surface. An icon can reinforce a visible label, identify a compact action, or make a status easier to recognize in a repeated layout.',
    'Use semantic theme colors and a consistent size so icons fit the surrounding text and controls. Give a standalone, meaningful icon an accessibilityLabel. For an icon-only action, make the action target large enough to press and label it with the action it performs.',
    ['button', 'press']
  ],
  image: [
    'Use NImage to display local artwork, remote images, and thumbnails inside the UI. Reserve space with width and height in feeds or cards so the layout stays stable while the image loads.',
    'Choose contentFit based on whether a cropped image is acceptable. Provide alt text for meaningful images and choose a fallbackSource that matches the available space. Use onError to record or recover from a failed source and check the fallback on a slow connection.',
    ['card', 'platform-view']
  ],
  input: [
    'Use NInput for a single line of text such as a display name or an email address. Put the question in a visible label and reserve placeholder text for a brief example of the expected value.',
    'Use value and onChangeText when form state owns the value. Put validation feedback in error and instructions in helperText so the user knows what to correct. Pick a type appropriate to the field and use NTextarea where longer answers can span lines.',
    ['textarea', 'search-field']
  ],
  'input-otp': [
    'Use NInputOtp for a short verification code from email or a text message. Enter the expected length and describe the destination or delivery method so the user knows which code to look for.',
    'Configure maxLength, pattern, and separatorIndices to match the issued code format. Use value and onChange to validate the complete string in the authentication flow. Keep resend, expiration, and server-side verification in the surrounding form.',
    ['input', 'number-field']
  ],
  kbd: [
    'Use NKbd to identify a keyboard key or shortcut in a command guide, menu, or tooltip. Individual key labels let readers distinguish the literal keys from an action name such as Save or Find.',
    'Show the platform-appropriate command when keyboard modifiers differ. Keep the same action available through a named button or menu item for touch users. Pair the key hints with a plain-language description where an unfamiliar key name could be ambiguous.',
    ['code', 'tooltip']
  ],
  keyboard: [
    'Use NKeyboard on an engine surface where focused form fields and the software keyboard need to stay coordinated. Check how the screen behaves when the user opens a field near the bottom and moves between inputs.',
    'Use useNKeyboard when application logic also needs the keyboard visibility or dimensions. Give the screen a bounded layout and keep important controls reachable while the keyboard is shown. Test dismissal and focus changes on both mobile platforms with a real form.',
    ['use-keyboard', 'page']
  ],
  link: [
    'Use NLink for a named destination such as a documentation page, another screen, or an external site. Descriptive link text makes a destination understandable when a screen reader lists links outside their surrounding paragraph.',
    'Supply an href and choose a target only when the destination needs a separate browsing context. Use NButton or NPress for operations that change application state. Use NLinkify for text that already contains URLs and needs to preserve the rest of its wording.',
    ['linkify', 'button']
  ],
  linkify: [
    'Use NLinkify in messages, notes, or imported plain text that may include URLs. Readers can open the link while the surrounding text remains part of the same content.',
    'Use linkStyle to distinguish a link from ordinary text and onPress to coordinate navigation if the app needs its own handler. Review how the surrounding layout wraps long URLs. For editorial copy with known destinations, use NLink so the link can have a short, descriptive label.',
    ['link', 'markdown-view']
  ],
  list: [
    'Use NList for large feeds, result sets, and grids that would be expensive to mount in full. A stable key for each record gives the renderer a way to retain item identity across pagination, sorting, and updates.',
    'Bound the viewport with height or the surrounding layout and supply the appropriate item size estimate. Use onEndReached for pagination with an in-flight guard, and keep refreshing tied to the actual refresh request. Add an empty state for a completed query with no results.',
    ['scroll-view', 'empty-state']
  ],
  loading: [
    'Use NLoading while an indeterminate operation runs, such as starting the engine or waiting for the first network response. A short label is most useful when the work may take long enough for the user to wonder what is happening.',
    'Tie animating to the operation and replace the indicator with content or a clear error when it finishes. Provide a meaningful accessibilityLabel. Use NProgress when you can measure completion and NSkeleton when the incoming content’s layout is known.',
    ['progress', 'skeleton']
  ],
  'menu-item': [
    'Use NMenuItem for a short command inside a menu, such as Duplicate or Download. The title should identify the result directly, especially when two commands act on the same object.',
    'Use onAction for the command and preserve the disabled item when it explains an available action with an unmet prerequisite. Use separators to group related commands. For a persistent on-screen list of destinations, NActionItem can show a description and directional cue.',
    ['action-item', 'button']
  ],
  'number-field': [
    'Use NNumberField for a numeric quantity such as the number of seats, a file quality setting, or an item count. A visible label should identify the unit or purpose of the value.',
    'Set minValue, maxValue, and step to match the valid range and increment used by the application. Check submitted values against the same rules, especially when the field can start empty. Use NSlider when rough adjustment across a range matters more than entering a precise number.',
    ['slider', 'input']
  ],
  page: [
    'Use NPage for a screen that needs a viewport, safe-area handling, or coordination with the software keyboard. It gives content a predictable place to lay out and scroll inside a web or native host.',
    'Give the host a bounded viewport or use fillViewport where full-screen sizing fits the route. Choose safeArea and keyboard behavior based on the surrounding navigation, and check a long page on a phone with a field focused. Handle onError when the screen needs a recovery state.',
    ['theme', 'scroll-view', 'page-background-provider']
  ],
  'page-background-provider': [
    'Use NPageBackgroundProvider for a shared background across several page surfaces, such as screens in an onboarding flow or a report section. Set a common color or a pattern recipe at the scope where those screens live so each page can focus on its own content.',
    'Set value to a color string or to an object with color, pattern, and opacity as needed. Keep the provider outside the engine surface it configures, and pass background directly to an individual NPage when that page needs a different appearance. Check text contrast against the resulting backdrop in both themes.',
    ['page', 'pattern']
  ],
  pattern: [
    'Use NPattern to draw repeatable vector decoration on a hero, card, or empty state. A pattern can establish a visual identity across repeated views while preserving the underlying content and its reading order.',
    'Keep the decorative contrast low enough for text in both themes, and size the surface deliberately. Reuse a recipe for repeating motifs and test how it crops as the container changes width. Use DrawingCanvas when the user needs to edit artwork.',
    ['theme', 'drawing-canvas']
  ],
  'platform-view': [
    'Use NPlatformView when part of an engine screen needs the host renderer, such as a platform-native view or a browser element that manages its own input. Keep the embedded area small enough for the surrounding engine layout to remain predictable.',
    'Give the embedded view a clear size and test focus, touch handling, and overflow on the target platform. Pass a label when the embedded content needs a named region. Use NView for regular engine layout and keep behavior specific to the platform inside the boundary.',
    ['view', 'page']
  ],
  press: [
    'Use NPress when custom content should act as a single pressable control, such as a tile or a compact icon action. This lets the layout stay custom while the action has a clear hit target.',
    'Use onPress for the action and provide an accessibilityLabel when the contents do not describe it aloud. Choose a role or type appropriate to how the target behaves, and preserve visible feedback for focus, pressed, and disabled states. Use NButton where a standard label and button style fit.',
    ['button', 'action-item']
  ],
  progress: [
    'Use NProgress for measurable work, such as uploading a file, completing setup steps, or moving through a batch of tasks. Pair the visual bar with an accessible label that identifies what is progressing.',
    'Normalize the reported value to the range documented by the component and use showLabel when users need a visible reading. Keep progress tied to actual completion signals. Use NLoading while the total work is unknown and show an explicit success or failure state when the operation ends.',
    ['loading', 'alert']
  ],
  radio: [
    'Use NRadio to represent one choice inside a radio group, for example a delivery speed or a payment preference. Every option should state its meaning plainly and stay understandable even if the list is reordered.',
    'Give each option its own stable value and let the surrounding NRadioGroup manage the selected one. Use the option label for the decision and the group label for the common question. For independent selections, use checkboxes so multiple options can be chosen.',
    ['radio-group', 'checkbox']
  ],
  'radio-group': [
    'Use NRadioGroup for a short list of mutually exclusive options that should all be visible. It lets users compare choices such as Standard and Express without opening an additional layer.',
    'Choose a horizontal or vertical arrangement based on label length and available width. Use value and onChange for a form-managed choice, and give the group a label that identifies the decision. Use stable option values so reordering or translating labels preserves selection.',
    ['radio', 'select']
  ],
  'refresh-control': [
    'Use NRefreshControl when pulling down should request fresh data in a scrollable screen. This interaction works well for feeds, inboxes, and activity views that already have a clear first item.',
    'Supply it through the scroll view’s refreshControl and keep refreshing true until the request completes. Prevent duplicate requests while refreshing, then preserve the current data if the refresh fails. Provide a visible status or retry path when the network is unavailable.',
    ['scroll-view', 'list']
  ],
  required: [
    'Use NRequired next to the label of a field that must be completed. The indicator is most useful when it forms part of the visible question and the field remains understandable to people using assistive technology.',
    'Keep the indicator consistent across the form and explain the required state if the visual marker is ambiguous. Validate the value in the application and show the field-specific error when it is missing. Group the marker with the label so it stays attached as the layout wraps.',
    ['input', 'alert']
  ],
  'safe-area': [
    'Use NSafeArea for content that should stay clear of a notch, rounded display edge, or system bar. A full-screen header and a bottom action row may need different edges protected in the same layout.',
    'Choose edges for the portion of the screen the component owns. Read the current insets from the nearest provider when custom overlays need exact dimensions, and check rotation and landscape. Coordinate with the navigation host to avoid adding the same inset twice.',
    ['safe-area-provider', 'use-safe-area-insets']
  ],
  'safe-area-listener': [
    'Use NSafeAreaListener when a layout needs to react to measurements outside the component consuming them, such as positioning a platform overlay beside an engine surface. It exposes changes in the safe-area frame and insets.',
    'Handle onChange and update state only when the measurements affect the target layout. Changes can arrive after rotation or when the host viewport changes size. For layout within the React subtree, use NSafeArea or the safe-area hooks directly.',
    ['safe-area', 'use-safe-area-frame']
  ],
  'safe-area-provider': [
    'Use NSafeAreaProvider to establish a measurement context for descendants. It is useful near a navigation root or around a separately measured surface that needs its own frame.',
    'Pass initialMetrics when reliable startup measurements are available so consumers can lay out early. Read measurements through the hooks inside the provider scope. Check which parts of the host already provide safe-area information before adding another nested boundary.',
    ['safe-area', 'safe-area-listener']
  ],
  'scroll-shadow': [
    'Use NScrollShadow on a bounded scroller when the off-screen content needs a visible cue. A subtle edge gradient is useful for horizontal tabs or selectable items that continue beyond the viewport.',
    'Choose the orientation and size the surrounding container so scrolling is possible. In both themes, keep the shadow subtle enough for nearby text to remain visible. Provide another cue when hidden content includes a key action, such as a partially visible next item or a named navigation control.',
    ['scroll-view', 'tabs']
  ],
  'scroll-view': [
    'Use NScrollView for a modest collection of mixed children such as a settings form, a help article, or a row of cards. It keeps the content in one scroller while allowing different layouts and controls inside.',
    'Size the viewport through its parent and set horizontal only when the reading order works across that axis. Set contentContainerStyle for spacing inside the scroll area. Use NList for large, repeating records that benefit from windowing, and use refreshControl when the data can be reloaded.',
    ['list', 'refresh-control']
  ],
  'search-field': [
    'Use NSearchField to collect a query for a nearby collection, command palette, or library. A label and a short example can help users understand whether the search covers names, tags, or longer content.',
    'Use value with onChange for live filtering and onSubmit when the search should run only after confirmation. Debounce expensive asynchronous requests and discard stale responses when a newer query wins. Show an empty state that suggests clearing the query or changing filters.',
    ['input', 'empty-state']
  ],
  select: [
    'Use NSelect for a group of named options when keeping the entire list visible would take too much room. Search is useful for larger datasets such as locations or product categories, and multiple selection works for independent choices.',
    'Keep option values stable and use onChangeOptions to update form state with the selected options. Set isLoading while remote data is being fetched and enable clearing where a blank choice is valid. A radio group is easier to compare when there are only a few mutually exclusive choices.',
    ['radio-group', 'search-field']
  ],
  sheet: [
    'Use NSheet for a modal task linked to the current screen, such as choosing a filter or reviewing item details. The edge presentation makes it useful on narrow screens where a full dialog would crowd the content.',
    'Choose snapPoints based on the amount of content and decide whether swiping can dismiss the task safely. Coordinate isOpen and onOpenChange in the parent so buttons and gestures agree about the state. Test a long sheet with the software keyboard present.',
    ['dialog', 'drawer']
  ],
  skeleton: [
    'Use NSkeleton as a placeholder for content whose dimensions are known, such as an avatar or a row of text. Reserving the same space before the content arrives makes the transition easier to follow.',
    'Match the placeholder dimensions to the real component and remove it when the loading state ends. Keep the status available through accessible text when the wait matters. Use a skeleton group for several related placeholders and a loading indicator when no structure is known.',
    ['skeleton-group', 'loading']
  ],
  'skeleton-group': [
    'Use NSkeletonGroup to lay out multiple placeholders for the same region, such as a card with a cover image, title, and two text lines. The arrangement should approximate the finished content without suggesting that the placeholders are real data.',
    'Use the same spacing as the final layout and swap the group when data is ready. Add a meaningful status label for the region if users need to know what is loading. Reserve the empty state for successful requests that return no records.',
    ['skeleton', 'empty-state']
  ],
  slider: [
    'Use NSlider for adjustments within a continuous-looking range, such as zoom, volume, or a preview setting. It helps users explore a value by dragging and see the effect as they move.',
    'Set min, max, and step to the units the application uses, and enable showOutput when the current value needs to be visible. Supply an accessible label that names the adjustment. Pair the slider with a number field when precise entry is part of the workflow.',
    ['number-field', 'switch']
  ],
  switch: [
    'Use NSwitch for a persistent on or off setting that can take effect immediately, such as notifications or a display preference. Keep the label stable across both states so it names the setting rather than the next action.',
    'Keep the checked state in sync with the underlying setting and make any asynchronous failure visible. Use a checkbox when a choice is part of a larger form to be submitted later. Keep disabled settings visible only when they help explain an unmet condition.',
    ['checkbox', 'toggle-button']
  ],
  tabs: [
    'Use NTabs for sibling views at the same level, such as Activity, Files, and Settings inside a project. A short tab list gives each area a clear name and keeps switching within the same screen.',
    'Use stable item identifiers and control value when navigation or saved state determines the selected tab. Give the tab list an accessible name when several groups appear together. Keep major destinations in a drawer or navigation structure when they are separate screens.',
    ['tabs-content', 'drawer']
  ],
  'tabs-content': [
    'Use NTabsContent for the panel associated with a tab. It lets each tab have a focused content region while the tab list remains in the same place across selections.',
    'Match the item identifier to the entry declared by the surrounding NTabs. Keep panel-specific state in the panel or a parent according to whether it should survive switching. Check focus order when one panel has interactive fields and another contains only text.',
    ['tabs', 'view']
  ],
  text: [
    'Use NText for headings, field copy, and descriptions inside an engine layout. Choose a semantic tag on the web when the text is a heading or paragraph so the document structure reflects the visual hierarchy.',
    'Use theme tokens and text variants consistently, and reserve numberOfLines for places where truncation is acceptable. Check translated labels and larger font settings. Provide the full wording somewhere reachable when clipped text includes a critical instruction or value.',
    ['code', 'markdown-view']
  ],
  textarea: [
    'Use NTextarea for descriptions, feedback, comments, and messages that span more than one line. Give the field enough space to read what was entered and use a visible label to describe the expected response.',
    'Use rows for the initial writing area and maxLength when the submission has a genuine size limit. Keep value and onChangeText in sync with form state, and put error text beside the field. Test the layout while the mobile keyboard is open.',
    ['input', 'keyboard']
  ],
  theme: [
    'Use NTheme to establish the active appearance, semantic color roles, and engine surface for a screen. Set palettes for light and dark modes so controls, text and charts can share readable colors across platforms.',
    'Place the theme scope where it can follow the application preference and inherit through nested engine views. Use surface={false} around a host layout when you are supplying tokens without creating a new surface. Keep component defaults narrow enough for screen-specific variants to remain useful.',
    ['use-theme', 'page']
  ],
  toast: [
    'Use NToast for a brief update after an action such as copying a value or saving a draft. The message should be understandable at a glance and leave the application usable while it is visible.',
    'Use the toast host supplied by NTheme or mount a host for manual ownership. Keep critical information available in the screen itself, especially when the user needs time to read a recovery step. Use NAlert where the issue should stay beside the affected content.',
    ['toast-host', 'alert']
  ],
  'toast-host': [
    'Use NToastHost when the application needs explicit ownership of where queued toast messages appear. A host near the screen or app root can make notifications consistent across several actions and views.',
    'Coordinate manual hosting with NTheme so the presentation is owned by the intended surface. Check toast placement near system insets and the keyboard, and keep important errors or instructions on the page. Use NToast to send the individual messages.',
    ['toast', 'theme']
  ],
  'toggle-button': [
    'Use NToggleButton for an action with a persistent pressed state, such as enabling bold text or pinning a filter. The selected style should make the current state visible without changing the meaning of the action label.',
    'Use isSelected with onChange when the state is shared with an editor or another control. For an icon-only toggle, give the action a descriptive accessibilityLabel. Use NSwitch for an immediately applied setting and a radio group for a set of exclusive choices.',
    ['switch', 'button-group']
  ],
  tooltip: [
    'Use NTooltip for a brief explanation beside a control, such as expanding an unfamiliar icon name or clarifying a compact setting. Keep the message short enough that the underlying task remains easy to see.',
    'Give the control a meaningful name and use the tooltip as additional context. Place essential instructions in visible text so they are available on touch screens and when the hint is closed. Use NAlert when the user needs a longer message or a recovery action.',
    ['icon', 'kbd']
  ],
  'use-drawer': [
    'Use useNDrawer in a descendant that needs to open, close, or read the containing drawer. A common case is closing the panel after a navigation row chooses its destination.',
    'Call the hook within the drawer scope so it can reach the corresponding controls. Keep the drawer state close to where the navigation decision is made, and coordinate a controlled drawer through its parent. Use NDrawer to define the actual panel and its content.',
    ['drawer', 'action-item']
  ],
  'use-keyboard': [
    'Use useNKeyboard when a screen reacts to software keyboard visibility or dimensions, such as moving a bottom action row while a comment field is focused. This keeps the adjustment tied to the actual keyboard state.',
    'Read the values within the keyboard-aware layout and test opening, switching fields, and dismissing the keyboard. Coordinate with NPage so the same space is not applied twice. Keep the primary form action reachable while the keyboard covers part of the screen.',
    ['keyboard', 'page']
  ],
  'use-safe-area-frame': [
    'Use useNSafeAreaFrame for current safe-area frame dimensions when a layout or overlay needs to align with that measurement. It is useful when a hosted screen may resize, rotate, or occupy only part of the window.',
    'Read the frame within the matching provider and use the returned dimensions to calculate layout from the current measurements. Use useNSafeAreaInsets when the calculation specifically needs distances from individual edges. Keep both measurements in the same provider scope.',
    ['safe-area-provider', 'use-safe-area-insets']
  ],
  'use-safe-area-insets': [
    'Use useNSafeAreaInsets to read the top, right, bottom, and left spacing for the current safe-area context. Apply an inset when custom content such as a floating control or overlay needs to clear a device edge.',
    'Use only the relevant edges in your calculation and update layout when the values change. NSafeArea can apply insets for an ordinary container. Coordinate with the parent navigator or screen so existing padding and calculated insets stay consistent.',
    ['safe-area', 'use-safe-area-frame']
  ],
  'use-system-bars': [
    'Use useNSystemBars when an iOS or Android screen needs native system bars to match a surface, such as a full-screen photo or a dark playback view. Choose a bar appearance that keeps the system icons legible over the current background.',
    'Use a compatible navigation focus source when the override belongs to one screen in a stack. Let the surrounding appearance take effect when the screen leaves that focus. Test on each platform because Android also has a navigation bar and device settings can affect its appearance.',
    ['theme', 'safe-area']
  ],
  'use-theme': [
    'Use useNTheme when an application screen needs to read the active appearance or change the selected light, dark, or system mode. The hook gives an appearance chooser or theme-aware control access to the same state as the surrounding UI.',
    'Read the resolved appearance when choosing a specific asset and use semantic roles for ordinary colors. Set the preference through the theme controls so descendants receive the update. Use NTheme for the palette, appearance scope, and persistence configuration.',
    ['theme', 'pattern']
  ],
  view: [
    'Use NView to arrange children into rows, columns, panels, or named sections. It is the foundation for layouts that need the engine’s theme and spacing rules without the behavior of a button or input.',
    'Use className and style for layout, and choose an appropriate semantic tag or role where the region has a meaning in the document. Give rows room to wrap or shrink when labels grow. Add a bounded scroll container only for content that needs its own viewport.',
    ['card', 'platform-view']
  ],
  'animation-view': [
    'Use AnimationView to animate a view’s position, opacity, or other supported style values from engine-driven animation state. It fits transitions in which a panel or element stays mounted while its presentation changes.',
    'Give the view a clear initial style and keep the final state usable when motion is reduced. Use layout for the underlying size and position, then apply animated values for the transition. Keep timing tied to the task so controls become usable when the content is ready.',
    ['view', 'confetti']
  ],
  'drawing-canvas': [
    'Use DrawingCanvas for a drawing workspace, an annotation surface, or a small illustration editor. It displays an engine drawing document and handles editing in the same viewport where the artwork is shown.',
    'Give the canvas a bounded size and tie tools, undo, and export to the drawing document used by the view. Keep editing controls easy to reach on touch screens. Use NPattern for decorative artwork that does not need an editable document.',
    ['pattern', 'view']
  ],
  'game-view': [
    'Use GameView to host a rendered scene inside a React or React Native game screen. It is the bridge between the game world, frame updates, and controls layered around the viewport.',
    'Keep the game world stable across ordinary UI updates and release resources when the scene ends. Give the viewport a defined size and coordinate pause or resume with screen visibility. Use Joystick for directional touch input where the game needs a continuous movement control.',
    ['joystick', 'page']
  ],
  joystick: [
    'Use Joystick for continuous directional input in a touch game, such as moving a character or steering a vehicle. Place the control within comfortable reach and keep it clear of HUD controls and safe-area edges.',
    'Use the direction or magnitude in the game’s update loop and stop movement when the control returns to neutral. Test the dead zone, hand position, and simultaneous actions on a phone. Provide a keyboard or controller path when the game also targets desktop players.',
    ['game-view', 'safe-area']
  ],
  'markdown-view': [
    'Use NMarkdown to display documentation, formatted notes, or article content with headings, links, lists, and code. It keeps document content separate from the engine layout that hosts it.',
    'Pass the Markdown source or parsed document and use blockSpacing, styles, and classNames to match the active theme. Check long code lines, links, and nested lists in a narrow layout. On server builds that parse Markdown, make the packaged WASM asset available.',
    ['text', 'code']
  ],
  'video-player': [
    'Use VideoPlayer to show a clip inside an engine screen with optional playback controls. Choose the viewport size and content fit according to whether the entire frame should be visible or the media is meant to fill its container.',
    'Give users a clear way to start, pause, and control audio. Use playback status or error callbacks when the screen needs to show buffering, recovery, or completion feedback. Check the source and its loading behavior on the platforms that will play it.',
    ['image', 'platform-view']
  ]
} satisfies Record<ComponentSlug, ComponentGuide>;

export const legacyComponentDocumentation = {
  avatar: 'Use initials as a fallback when a profile photo is absent, and keep the same dimensions for both so rows stay aligned. In a contact list, pair the avatar with visible names and let the name identify the person. On its own, the image needs text that explains whose account it represents.',
  'avatar-group': 'Show a few representative members and use the overflow count to communicate how many more belong to the group. If the group opens a member list, give that action a name and make the number available as text. Keep overlapping avatars decorative when the nearby list names each person.',
  breadcrumbs: 'Use breadcrumbs when a page has a meaningful position in a category or folder hierarchy. Link the preceding levels and keep the current page identified. On narrow screens, prioritize the immediate parent and the current location so users can orient themselves without scanning a long line.',
  calendar: 'Use the calendar view when surrounding dates matter, such as seeing where a booking falls within a month. Keep the selected date in the form state and use the available date constraints to express the booking window. State the relevant date or time-zone convention if availability depends on locale.',
  'checkbox-group': 'Use a checkbox group for filters or preferences that can be combined. Keep selected values stable if item order changes, and give the group a label that states the common decision. If selections change query results immediately, show the filter state near the results.',
  'date-field': 'Use a date field when people are likely to know the exact value and prefer entering it directly. Show the expected date format near the control, keep the entered value during validation, and describe how to correct an invalid or unavailable date.',
  'date-range-picker': 'Use a range selector for reporting periods, reservations, or other paired dates. Label the start and end, clarify whether the end date is included, and check that the range stays valid when either endpoint changes independently. Give both dates the same calendar convention.',
  disclosure: 'Use a disclosure for one optional explanation such as shipping details or a troubleshooting hint. Give the trigger a label that describes the hidden material. Keep essential actions visible when the panel is closed, and use an accordion when several related panels need the same behavior.',
  menu: 'Use a menu for a group of short commands associated with an item or screen. Put related commands together and make destructive commands easy to distinguish through their wording. Return the user to a sensible place in the interface when a menu closes.',
  'infinite-scroll': 'Fetch the next page when the user approaches the end of the available results. Maintain stable record keys when pages append, keep only one request for the next page in flight, and show when the collection is complete. Provide an explicit action for a failed fetch.',
  'list-box': 'Use a list box when several selectable values should remain visible while the user makes a choice. Provide a label for the set, preserve selected values when filtering, and check keyboard interaction for the first and last options. Use a compact select when the list cannot stay open.',
  meter: 'Use a meter for a reading within a known range, such as storage usage or a quality score. Include units and the actual bounds in text so color does not carry the result alone. Use a progress indicator when the reading describes an operation moving toward completion.',
  pagination: 'Use pagination when people benefit from returning to a specific page or browsing a stable sequence of results. Keep the current page in the URL where appropriate, reset it when filters invalidate it, and show whether previous and next pages are available.',
  popover: 'Use a popover for lightweight information or controls related to an anchor, such as a filter attached to a toolbar button. Make the open state easy to identify and check how it fits near viewport edges. Use a dialog if the task needs a dedicated focus scope.',
  'progress-circle': 'Use a circular indicator when progress must fit in a compact square area. Pair the graphic with the name of the operation and an exact value if the user needs it. Distinguish measurable completion from an indeterminate wait and show a separate final status.',
  'switch-group': 'Use a switch group for neighboring settings that take effect independently, such as several notification types. Reuse a common preference label convention and keep each switch synchronized with its own value. If saving one setting fails, show which option was affected.',
  table: 'Use a table when the reader needs exact values for several records and attributes. Keep headers visible and clearly name each column. On a narrow screen, preserve the available columns through a scroll area and give readers a real cue that more data is off-screen.',
  'tag-group': 'Use a tag group for a collection of short labels, such as filters, categories, or recipients. Allow items to wrap and keep the label readable if the tag also has a remove control. Give a removable item a unique action name, such as Remove research filter.',
  'time-field': 'Use a time field when the decision is about a clock time, such as a weekly opening hour or reminder. Make the expected clock format and any time-zone implications explicit. Keep the associated date separate if the user may change it independently.',
  toolbar: 'Use a toolbar to group frequently used actions near the content they affect. Put complementary actions next to each other and give icon-only controls names. When actions overflow at narrow widths, keep the primary commands reachable and preserve a way to find the remaining ones.'
} satisfies Record<keyof typeof legacyComponentAlternatives | 'avatar', string>;
