import type { ComponentType } from "react";
import DdayCalculator from "./dday/Calculator";
import FreelancerTaxCalculator from "./freelancer-tax/Calculator";
import KoreanAgeCalculator from "./korean-age/Calculator";

import SalaryCalculator from "./salary/Calculator";
import InsuranceCalculator from "./insurance/Calculator";
import HourlyWageCalculator from "./hourly-wage/Calculator";
import SeveranceCalculator from "./severance/Calculator";
import AnnualLeaveCalculator from "./annual-leave/Calculator";
import VatCalculator from "./vat/Calculator";
import LoanCalculator from "./loan/Calculator";
import EarlyRepaymentCalculator from "./early-repayment/Calculator";
import LoanLimitCalculator from "./loan-limit/Calculator";
import AcquisitionTaxCalculator from "./acquisition-tax/Calculator";
import RentConversionCalculator from "./rent-conversion/Calculator";
import FuelCostCalculator from "./fuel-cost/Calculator";
import QrCodeCalculator from "./qr-code/Calculator";
import ImageCompressCalculator from "./image-compress/Calculator";
import SavingsCalculator from "./savings/Calculator";
import BrokerageCalculator from "./brokerage/Calculator";
import AreaCalculator from "./area/Calculator";
import BmiCalculator from "./bmi/Calculator";
import PercentCalculator from "./percent/Calculator";
import CharCountCalculator from "./char-count/Calculator";
import YearEndTaxCalculator from "./year-end-tax/Calculator";
import CardDeductionCalculator from "./card-deduction/Calculator";
import RentCreditCalculator from "./rent-credit/Calculator";
import CarTaxCalculator from "./car-tax/Calculator";
import DependentCheckCalculator from "./dependent-check/Calculator";
import AnnualLeavePayCalculator from "./annual-leave-pay/Calculator";
import OrdinaryWageCalculator from "./ordinary-wage/Calculator";
import BusinessDaysCalculator from "./business-days/Calculator";
import HolidaysCalculator from "./holidays/Calculator";
import UnemploymentCalculator from "./unemployment/Calculator";
import EarnedIncomeCreditCalculator from "./earned-income-credit/Calculator";
import MedianIncomeCalculator from "./median-income/Calculator";
import GlobalIncomeTaxCalculator from "./global-income-tax/Calculator";
import HousingScoreCalculator from "./housing-score/Calculator";
import ParentalLeaveCalculator from "./parental-leave/Calculator";
import UnitPriceCalculator from "./unit-price/Calculator";
import AirconSizeCalculator from "./aircon-size/Calculator";
import ServingSizeCalculator from "./serving-size/Calculator";
import ApplianceElectricityCalculator from "./appliance-electricity/Calculator";

/** slug → 계산기 화면 컴포넌트 */
export const CALCULATOR_COMPONENTS: Record<string, ComponentType> = {
  "freelancer-tax": FreelancerTaxCalculator,
  dday: DdayCalculator,
  "korean-age": KoreanAgeCalculator,
  salary: SalaryCalculator,
  insurance: InsuranceCalculator,
  "hourly-wage": HourlyWageCalculator,
  severance: SeveranceCalculator,
  "annual-leave": AnnualLeaveCalculator,
  vat: VatCalculator,
  loan: LoanCalculator,
  "early-repayment": EarlyRepaymentCalculator,
  "loan-limit": LoanLimitCalculator,
  "acquisition-tax": AcquisitionTaxCalculator,
  "rent-conversion": RentConversionCalculator,
  "fuel-cost": FuelCostCalculator,
  savings: SavingsCalculator,
  brokerage: BrokerageCalculator,
  area: AreaCalculator,
  bmi: BmiCalculator,
  percent: PercentCalculator,
  "char-count": CharCountCalculator,
  "qr-code": QrCodeCalculator,
  "image-compress": ImageCompressCalculator,
  "year-end-tax": YearEndTaxCalculator,
  "card-deduction": CardDeductionCalculator,
  "rent-credit": RentCreditCalculator,
  "car-tax": CarTaxCalculator,
  "dependent-check": DependentCheckCalculator,
  "annual-leave-pay": AnnualLeavePayCalculator,
  "ordinary-wage": OrdinaryWageCalculator,
  "business-days": BusinessDaysCalculator,
  holidays: HolidaysCalculator,
  unemployment: UnemploymentCalculator,
  "earned-income-credit": EarnedIncomeCreditCalculator,
  "median-income": MedianIncomeCalculator,
  "global-income-tax": GlobalIncomeTaxCalculator,
  "housing-score": HousingScoreCalculator,
  "parental-leave": ParentalLeaveCalculator,
  "unit-price": UnitPriceCalculator,
  "aircon-size": AirconSizeCalculator,
  "serving-size": ServingSizeCalculator,
  "appliance-electricity": ApplianceElectricityCalculator,
};
