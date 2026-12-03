## What this shows

- `defineStore` holds the tasks and selected filter. Computed values update the visible tasks, the remaining count and whether **Clear completed** is available.
- Store actions batch updates. **Clear completed** removes finished tasks in one action.
- `defineFormContract` and `validateForm` check the trimmed title. A signal gives the Faifo Design field its error message.
- `mount` updates the page as the store and form feedback change.

[Use Faifo Design with ketjs-view](/develop/ketjs-view/)
