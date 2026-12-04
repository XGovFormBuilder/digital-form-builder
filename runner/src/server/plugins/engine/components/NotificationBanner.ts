import { ComponentBase } from "./ComponentBase";
import { ViewModel } from "./types";
import { FormData, FormSubmissionErrors } from "../types";

export class NotificationBanner extends ComponentBase {
  getViewModel(formData: FormData, errors: FormSubmissionErrors): ViewModel {
    return {
      ...super.getViewModel(formData, errors),
      content: this.renderUserTemplate(this.content, formData),
    };
  }
}
