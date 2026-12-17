import { reactive } from 'vue'

/** Promise-based confirmation dialog rendered once by <ConfirmHost/>. */
export const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  tone: 'primary',
  input: null, // { label, placeholder, required } for an optional reason field
  value: '',
  _resolve: null,
})

export function useConfirm() {
  return function confirm(opts) {
    Object.assign(confirmState, {
      title: 'Are you sure?',
      message: '',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      tone: 'primary',
      input: null,
      value: '',
      ...opts,
      open: true,
    })
    return new Promise((resolve) => { confirmState._resolve = resolve })
  }
}

export function settleConfirm(result) {
  const resolve = confirmState._resolve
  confirmState.open = false
  confirmState._resolve = null
  if (resolve) resolve(result && confirmState.input ? { confirmed: true, value: confirmState.value } : result)
}
