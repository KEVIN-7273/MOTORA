import Errors, { HttpCode, Message } from "../libs/Errors";
import { ViewInput } from "../libs/types/view";
import ViewModel from "../schema/View.model";

class ViewService {
  private readonly viewModel;

  constructor() {
    this.viewModel = ViewModel;
  }

  // true - birinchi ko'rish (yozildi), false - oldin ko'rgan (unique index rad etdi)
  public async insertMemberView(input: ViewInput): Promise<boolean> {
    try {
      // DB: views kolleksiyasiga yangi view yoziladi (a'zo + product + guruh unique)
      await this.viewModel.create(input);
      return true;
    } catch (err: any) {
      if (err?.code === 11000) return false;
      console.log("Error, model:insertMemberView:", err);
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }
}

export default ViewService;
