/**
 * Centralized Thai (default) + English UI strings (DESIGN_SYSTEM §5 & DS-08).
 * Keeps Gregorian ISO dates internally; formats display dates locale-aware with 24-hour clock.
 * Keeps ordinary daily-planning flows free of internal jargon (UTC, repository, schema, P0).
 */

import { DateTime } from 'luxon';
import type { IanaZone, ISODate } from '../domain/types';

export type AppLocale = 'th' | 'en';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppStrings {
  brandName: string;
  nav: {
    today: string;
    categories: string;
    settings: string;
    primaryNavLabel: string;
  };
  status: {
    savedOnDevice: string;
    demoSandboxBadge: string;
    offlineBadge: string;
    outdatedTabTitle: string;
    outdatedTabBody: string;
    reloadTabButton: string;
    updateBannerTitle: string;
    updateBannerBody: string;
    updateBlockedUnsaved: string;
    applyUpdateButton: string;
    laterButton: string;
    storageErrorTitle: string;
    storageRetryButton: string;
    storageQuotaHint: string;
    storageUnavailableHint: string;
    storageMigrationHint: string;
    storageBlockedHint: string;
    storageIncompatibleHint: string;
    storageAbortedHint: string;
  };
  today: {
    heading: string;
    addActivity: string;
    addFirstActivity: string;
    copyDay: string;
    returnToToday: string;
    prevWeek: string;
    nextWeek: string;
    pickDateLabel: string;
    demoBannerTitle: string;
    demoBannerBody: string;
    returnToMySchedule: string;
    resetDemo: string;
    clearDemo: string;
    sectionTimeline: string;
    sectionAllDay: string;
    sectionTasks: string;
    addTask: string;
    emptyScheduleTitle: string;
    emptyScheduleBody: string;
    emptyDemoBody: string;
    emptyTasksBody: string;
    privateLabel: string;
    allDayLabel: string;
    overnightLabel: string;
    overlapWarning: string;
    completedLabel: string;
    plannedLabel: string;
    reminderPrefSavedOnly: string;
    editButton: string;
    duplicateButton: string;
    deleteButton: string;
    scheduleTaskButton: string;
    linkedToScheduleTag: string;
    dueDatePrefix: string;
    completedTasksDisclosure: (count: number) => string;
    reopenTaskButton: string;
    gapLabel: string;
    gapAddAction: string;
    gapAddAria: (range: string) => string;
    gapBelowMinNote: string;
    emptyDaySubtleHint: string;
    nowMarkerLabel: (clock: string) => string;
  };
  editor: {
    createTitle: string;
    editTitle: string;
    titleLabel: string;
    titlePlaceholder: string;
    dateSummaryLabel: string;
    changeDateButton: string;
    timeLengthModeLabel: string;
    durationModeOption: string;
    endTimeModeOption: string;
    durationMinutesLabel: string;
    moreDetailsButton: string;
    hideDetailsButton: string;
    moreDetailsHint: string;
    gapContextNotice: (range: string, maxDuration: string) => string;
    scheduleKindLabel: string;
    timedOption: string;
    allDayOption: string;
    startDateLabel: string;
    startTimeLabel: string;
    endDateLabel: string;
    endTimeLabel: string;
    allDayDaysLabel: string;
    overnightNotice: (startDateText: string, endDateText: string) => string;
    makeOvernightButton: string;
    categoryLabel: string;
    noCategoryOption: string;
    archivedCategoryTag: string;
    locationLabel: string;
    locationPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    busyLabel: string;
    reminderLabel: string;
    reminderOffsetLabel: string;
    reminderHonestNote: string;
    overlapWarningTitle: string;
    overlapConfirmCheckbox: string;
    validationTitleRequired: string;
    validationEndAfterStart: string;
    validationDurationPositive: string;
    validationOverlapConfirmRequired: string;
    revalidatedOverlapNotice: string;
    conflictTitle: string;
    conflictBody: string;
    conflictLatestLabel: string;
    conflictLoadLatest: string;
    conflictKeepDraft: string;
    unsavedConfirmMessage: string;
    discardChanges: string;
    keepEditing: string;
    saveButton: string;
    savingButton: string;
    cancelButton: string;
    deleteActivityButton: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteKeepTask: string;
    deleteWithTask: string;
    deleteConfirmAction: string;
  };
  duplicate: {
    activityTitle: string;
    dayTitle: string;
    targetDateLabel: string;
    previewHeading: string;
    emptySource: string;
    overnightTag: string;
    overlapTag: string;
    conflictPolicyLabel: string;
    skipOverlaps: string;
    keepOverlaps: string;
    privateResetNote: string;
    confirmButton: string;
    successNotice: (created: number, skipped: number) => string;
  };
  taskModal: {
    createTitle: string;
    editTitle: string;
    scheduleTitle: string;
    titleLabel: string;
    titlePlaceholder: string;
    dueDateLabel: string;
    dueDateHint: string;
    saveTaskButton: string;
    scheduleCommitButton: string;
    deleteTaskButton: string;
    markDoneButton: string;
    reopenTaskButton: string;
    completedStatusNote: string;
  };
  categories: {
    heading: string;
    subtitle: string;
    addCategory: string;
    editCategory: string;
    emptyBody: string;
    labelField: string;
    labelPlaceholder: string;
    colorField: string;
    iconField: string;
    durationField: string;
    minutesSuffix: string;
    defaultReminderField: string;
    sharingSuggestionField: string;
    sharingSuggestionNote: string;
    visibilityPrivate: string;
    visibilityBusyOnly: string;
    visibilityPermitted: string;
    openToJoinSuggestion: string;
    archiveButton: string;
    unarchiveButton: string;
    archivedHeading: string;
    archivedNotice: string;
    colorNames: {
      blue: string;
      orange: string;
      lime: string;
      brown: string;
    };
  };
  backup: {
    heading: string;
    description: string;
    privateNotesWarning: string;
    exportButton: string;
    exportDemoDisabled: string;
    exportSuccess: string;
    importHeading: string;
    importChooseFile: string;
    importHint: string;
    dryRunTitle: string;
    dryRunExportedAt: string;
    dryRunZone: string;
    dryRunCategories: string;
    dryRunActivities: string;
    dryRunTasks: string;
    dryRunRoutines: string;
    dryRunNotesPresent: string;
    dryRunRemindersResetNote: string;
    newWorkspaceNameLabel: string;
    confirmRestoreButton: string;
    cancelRestoreButton: string;
    restoreSuccess: (label: string) => string;
  };
  pwa: {
    installHeading: string;
    installButton: string;
    installedBadge: string;
    iosInstallButton: string;
    iosModalTitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    desktopHint: string;
  };
  foregroundCue: {
    heading: string;
    body: string;
    triggerButton: string;
    dismissButton: string;
    activeBannerTitle: string;
    activeBannerBody: string;
  };
  capabilities: {
    heading: string;
    intro: string;
    recheckButton: string;
    runtimeSectionHeading: string;
    originLabel: string;
    secureContextLabel: string;
    zoneLabel: string;
    notificationPermLabel: string;
    derivedReminderStateLabel: string;
    standaloneLabel: string;
    probesHeading: string;
    deviceMatrixHeading: string;
    deviceMatrixIntro: string;
    statusLabels: {
      available: string;
      unavailable: string;
      restricted: string;
      notRun: string;
    };
    portsHeading: string;
    portsIntro: string;
    portsItems: Array<{ label: string; value: string }>;
    probeCopy: Record<string, { title: string; limitationNote: string }>;
    deviceMatrixCopy: Record<string, { scenario: string; targetPlatform: string; reason: string }>;
  };
  settings: {
    heading: string;
    workspaceHeading: string;
    workspaceDescription: string;
    newWorkspacePlaceholder: string;
    createWorkspaceButton: string;
    openDemoButton: string;
    exitDemoButton: string;
    activeTag: string;
    storageHeading: string;
    storageStatusLabel: string;
    storagePersistedYes: string;
    storagePersistedNo: string;
    storagePersistedUnknown: string;
    storageUsageLabel: string;
    requestPersistButton: string;
    storageNotBackupWarning: string;
    themeHeading: string;
    themeOptions: {
      system: string;
      light: string;
      dark: string;
    };
    languageHeading: string;
    developerDisclosureTitle: string;
    developerDisclosureSubtitle: string;
    decisionsHeading: string;
    decisionsIntro: string;
    decisionRows: Array<{ id: string; status: string; summary: string }>;
    deferredHeading: string;
    deferredIntro: string;
    deferredRows: Array<{ area: string; phase: string; status: string }>;
    gatesHeading: string;
    gatesRows: Array<{ id: string; status: string; scope: string }>;
  };
  common: {
    yes: string;
    no: string;
    close: string;
    cancel: string;
    save: string;
    demoOnlyTag: string;
    defaultWorkspaceLabel: string;
    restoredWorkspacePrefix: string;
  };
}

export const STRINGS: Record<AppLocale, AppStrings> = {
  th: {
    brandName: 'Yompaa',
    nav: {
      today: 'วันนี้',
      categories: 'หมวดหมู่',
      settings: 'ตั้งค่า',
      primaryNavLabel: 'เมนูหลัก Yompaa',
    },
    status: {
      savedOnDevice: 'บันทึกบนอุปกรณ์นี้',
      demoSandboxBadge: 'โหมดตัวอย่างชั่วคราว',
      offlineBadge: 'ออฟไลน์ · ใช้งานข้อมูลในเครื่องได้',
      outdatedTabTitle: 'มีแท็บอื่นอัปเดตโครงสร้างข้อมูลแล้ว',
      outdatedTabBody: 'กรุณารีโหลดหน้านี้ก่อนแก้ไขต่อเพื่อป้องกันข้อมูลขัดแย้งกัน',
      reloadTabButton: 'รีโหลดหน้านี้',
      updateBannerTitle: 'มีเวอร์ชันใหม่ของแอปพร้อมใช้งาน',
      updateBannerBody: 'ข้อมูลตารางในเครื่องของคุณจะไม่ถูกลบเมื่ออัปเดตหน้าเว็บ',
      updateBlockedUnsaved: 'กรุณาบันทึกหรือยกเลิกรายการที่กำลังแก้ไขอยู่ก่อนอัปเดต',
      applyUpdateButton: 'อัปเดตตอนนี้',
      laterButton: 'ไว้ทีหลัง',
      storageErrorTitle: 'ไม่สามารถบันทึกข้อมูลลงอุปกรณ์ได้',
      storageRetryButton: 'ลองเชื่อมต่อใหม่',
      storageQuotaHint: 'พื้นที่จัดเก็บของเบราว์เซอร์เต็ม แนะนำให้สำรองไฟล์และเคลียร์พื้นที่ในเบราว์เซอร์ก่อนลองใหม่ ข้อมูลที่พิมพ์ไว้ยังไม่สูญหาย',
      storageUnavailableHint: 'เบราว์เซอร์นี้จำกัดการจัดเก็บข้อมูลถาวร (เช่น โหมดไม่ระบุตัวตนหรือสิทธิ์จัดเก็บถูกปิด) แอปจะไม่แกล้งแสดงว่าบันทึกสำเร็จ',
      storageMigrationHint: 'อัปเกรดโครงสร้างข้อมูลในเครื่องไม่สำเร็จ ระบบยังคงรักษาข้อมูลเดิมไว้โดยไม่ล้างฐานข้อมูล',
      storageBlockedHint: 'มีแท็บ Yompaa อื่นเปิดค้างอยู่ กรุณาปิดหรือรีโหลดแท็บอื่นแล้วลองอีกครั้ง',
      storageIncompatibleHint: 'ข้อมูลในเครื่องถูกสร้างจากแอปเวอร์ชันที่ใหม่กว่า กรุณารีเฟรชเพื่อใช้เวอร์ชันล่าสุด',
      storageAbortedHint: 'การบันทึกถูกยกเลิกกลางคัน ข้อมูลเดิมยังคงสมบูรณ์ กรุณาลองบันทึกอีกครั้ง',
    },
    today: {
      heading: 'ตารางของฉัน',
      addActivity: 'เพิ่มกิจกรรม',
      addFirstActivity: 'เพิ่มกิจกรรมแรกของวันนี้',
      copyDay: 'คัดลอกวันนี้',
      returnToToday: 'กลับวันนี้',
      prevWeek: 'สัปดาห์ก่อน',
      nextWeek: 'สัปดาห์ถัดไป',
      pickDateLabel: 'เลือกวันที่',
      demoBannerTitle: 'โหมดตัวอย่างแยกต่างหาก',
      demoBannerBody:
        'ข้อมูลในโหมดนี้เป็นตัวอย่างจำลองแยกจากตารางจริงของคุณ การรีเซ็ตหรือล้างข้อมูลตัวอย่างจะไม่กระทบข้อมูลที่บันทึกไว้ในเครื่อง',
      returnToMySchedule: 'กลับตารางของฉัน',
      resetDemo: 'รีเซ็ตตัวอย่าง',
      clearDemo: 'ล้างตัวอย่าง',
      sectionTimeline: 'ตารางเวลารายชั่วโมง',
      sectionAllDay: 'ตลอดวัน',
      sectionTasks: 'งานที่ยังไม่ลงเวลา',
      addTask: 'เพิ่มงาน',
      emptyScheduleTitle: 'ยังไม่มีกิจกรรมในวันนี้',
      emptyScheduleBody:
        'เริ่มต้นวางแผนวันของคุณได้ทันที ข้อมูลทั้งหมดเป็นส่วนตัวและบันทึกไว้บนอุปกรณ์นี้',
      emptyDemoBody: 'ล้างข้อมูลตัวอย่างแล้ว กด "รีเซ็ตตัวอย่าง" เพื่อเรียกดูชุดสาธิตอีกครั้ง',
      emptyTasksBody: 'ยังไม่มีรายการงานที่รอลงเวลา',
      privateLabel: 'ส่วนตัว',
      allDayLabel: 'ตลอดวัน',
      overnightLabel: 'ข้ามวัน',
      overlapWarning: 'เวลาซ้อนกับรายการอื่น',
      completedLabel: 'เสร็จแล้ว',
      plannedLabel: 'วางแผนไว้',
      reminderPrefSavedOnly: 'บันทึกค่าเตือนไว้แล้ว (ยังไม่ส่งแจ้งเตือนพื้นหลัง)',
      editButton: 'แก้ไข',
      duplicateButton: 'คัดลอก',
      deleteButton: 'ลบ',
      scheduleTaskButton: 'ลงตาราง',
      linkedToScheduleTag: 'อยู่ในตารางเวลาแล้ว',
      dueDatePrefix: 'กำหนดส่ง',
      completedTasksDisclosure: (count) => `งานที่ทำเสร็จแล้ว (${count})`,
      reopenTaskButton: 'เปิดงานอีกครั้ง',
      gapLabel: 'ยังไม่มีแพลนช่วงนี้',
      gapAddAction: 'เพิ่ม',
      gapAddAria: (range) => `เพิ่มกิจกรรมช่วง ${range}`,
      gapBelowMinNote: 'ช่วงเวลาสั้นกว่า 1 นาที ไม่สามารถสร้างรายการได้',
      emptyDaySubtleHint:
        'แตะช่วงว่างด้านบนหรือกด "เพิ่มกิจกรรม" เพื่อเริ่มวางแผนส่วนตัวบนอุปกรณ์นี้',
      nowMarkerLabel: (clock) => `ตอนนี้ ${clock}`,
    },
    editor: {
      createTitle: 'เพิ่มกิจกรรมใหม่',
      editTitle: 'แก้ไขกิจกรรม',
      titleLabel: 'ชื่อกิจกรรม',
      titlePlaceholder: 'เช่น ประชุมทีม, อ่านหนังสือ, ออกกำลังกาย',
      dateSummaryLabel: 'วันที่',
      changeDateButton: 'เปลี่ยนวันที่',
      timeLengthModeLabel: 'รูปแบบความยาวเวลา',
      durationModeOption: 'ระยะเวลา',
      endTimeModeOption: 'เวลาสิ้นสุด',
      durationMinutesLabel: 'ระยะเวลา (นาที)',
      moreDetailsButton: 'รายละเอียดเพิ่มเติม',
      hideDetailsButton: 'ซ่อนรายละเอียดเพิ่มเติม',
      moreDetailsHint: 'หมวดหมู่ · วันที่ · ตลอดวัน · โน้ต · เตือนความจำ',
      gapContextNotice: (range, maxDuration) =>
        `กำลังเพิ่มในช่วงว่าง ${range} (ว่าง ${maxDuration})`,
      scheduleKindLabel: 'รูปแบบเวลา',
      timedOption: 'ระบุเวลาเริ่ม–จบ',
      allDayOption: 'ตลอดวัน',
      startDateLabel: 'วันที่เริ่ม',
      startTimeLabel: 'เวลาเริ่ม',
      endDateLabel: 'วันที่สิ้นสุด',
      endTimeLabel: 'เวลาสิ้นสุด',
      allDayDaysLabel: 'จำนวนวัน',
      overnightNotice: (s, e) => `กิจกรรมข้ามคืน: เริ่ม ${s} และสิ้นสุด ${e}`,
      makeOvernightButton: 'ตั้งเป็นข้ามคืน (+1 วัน)',
      categoryLabel: 'หมวดหมู่ (ไม่บังคับ)',
      noCategoryOption: 'ไม่ระบุหมวดหมู่',
      archivedCategoryTag: 'เก็บถาวรแล้ว',
      locationLabel: 'สถานที่ (ส่วนตัว)',
      locationPlaceholder: 'ไม่บังคับ',
      notesLabel: 'บันทึกเพิ่มเติม (ส่วนตัว)',
      notesPlaceholder: 'เก็บไว้ดูคนเดียวบนอุปกรณ์นี้',
      busyLabel: 'นับช่วงเวลานี้ว่าไม่ว่าง',
      reminderLabel: 'ตั้งค่าการเตือนความจำสำหรับรายการนี้',
      reminderOffsetLabel: 'เตือนล่วงหน้า (นาที)',
      reminderHonestNote:
        'บันทึกเฉพาะความต้องการไว้ในเครื่องเท่านั้น ระบบส่งแจ้งเตือนเมื่อปิดแอปหรือล็อกหน้าจอยังไม่เปิดใช้งาน',
      overlapWarningTitle: 'ช่วงเวลานี้ซ้อนทับกับรายการที่มีอยู่แล้ว:',
      overlapConfirmCheckbox: 'รับทราบเวลาซ้อนทับและต้องการบันทึกช่วงเวลานี้',
      validationTitleRequired: 'กรุณากรอกชื่อกิจกรรม',
      validationEndAfterStart: 'วันและเวลาสิ้นสุดต้องอยู่หลังวันและเวลาเริ่มต้น',
      validationDurationPositive: 'ระยะเวลาต้องอย่างน้อย 1 นาที',
      validationOverlapConfirmRequired: 'กรุณาติ๊กยืนยันรับทราบเวลาซ้อนทับก่อนบันทึก',
      revalidatedOverlapNotice:
        'ตารางมีการอัปเดตล่าสุดและเวลานี้ซ้อนกับรายการอื่น กรุณาตรวจสอบและยืนยันก่อนบันทึก',
      conflictTitle: 'รายการนี้ถูกแก้ไขจากแท็บอื่นแล้ว',
      conflictBody: 'ฉบับร่างของคุณยังคงถูกเก็บไว้ เลือกว่าจะโหลดข้อมูลล่าสุดหรือบันทึกทับด้วยข้อมูลที่แก้ไขอยู่',
      conflictLatestLabel: 'ข้อมูลล่าสุดที่บันทึกไว้:',
      conflictLoadLatest: 'โหลดข้อมูลล่าสุด',
      conflictKeepDraft: 'บันทึกทับด้วยฉบับร่างนี้',
      unsavedConfirmMessage: 'คุณมีการแก้ไขที่ยังไม่ได้บันทึก ต้องการทิ้งการแก้ไขหรือไม่?',
      discardChanges: 'ทิ้งการแก้ไข',
      keepEditing: 'แก้ไขต่อ',
      saveButton: 'บันทึกกิจกรรม',
      savingButton: 'กำลังบันทึก...',
      cancelButton: 'ยกเลิก',
      deleteActivityButton: 'ลบกิจกรรมนี้',
      deleteConfirmTitle: 'ยืนยันการลบกิจกรรม',
      deleteConfirmBody: 'กิจกรรมนี้เชื่อมต่ออยู่กับรายการงาน เลือกวิธีจัดการงานที่เชื่อมอยู่:',
      deleteKeepTask: 'ลบเฉพาะเวลา (เก็บงานไว้ในรายการงาน)',
      deleteWithTask: 'ลบทั้งเวลาและรายการงาน',
      deleteConfirmAction: 'ยืนยันการลบ',
    },
    duplicate: {
      activityTitle: 'คัดลอกกิจกรรมไปยังวันอื่น',
      dayTitle: 'คัดลอกกิจกรรมทั้งวันไปยังวันอื่น',
      targetDateLabel: 'วันที่ปลายทาง',
      previewHeading: 'ตัวอย่างรายการที่จะสร้างใหม่',
      emptySource: 'ไม่มีกิจกรรมในวันนี้ให้คัดลอก',
      overnightTag: 'ข้ามคืน',
      overlapTag: 'เวลาซ้อนกับตารางปลายทาง',
      conflictPolicyLabel: 'วิธีจัดการเมื่อเวลาซ้อนทับในวันปลายทาง',
      skipOverlaps: 'ข้ามรายการที่เวลาซ้อนทับ',
      keepOverlaps: 'คัดลอกทั้งหมดแม้เวลาซ้อนทับ',
      privateResetNote: 'รายการที่คัดลอกจะเริ่มต้นเป็นส่วนตัวและสถานะ "วางแผนไว้" เสมอ',
      confirmButton: 'ยืนยันการคัดลอก',
      successNotice: (created, skipped) =>
        skipped > 0
          ? `คัดลอกแล้ว ${created} รายการ (ข้าม ${skipped} รายการที่เวลาซ้อน)`
          : `คัดลอกแล้ว ${created} รายการเรียบร้อย`,
    },
    taskModal: {
      createTitle: 'เพิ่มงานใหม่',
      editTitle: 'แก้ไขงาน',
      scheduleTitle: 'จัดงานลงตารางเวลา',
      titleLabel: 'ชื่องาน',
      titlePlaceholder: 'เช่น ส่งเอกสาร, ซื้อของเข้าบ้าน',
      dueDateLabel: 'กำหนดส่ง (ไม่บังคับ)',
      dueDateHint: 'กำหนดส่งเป็นเพียงวันครบกำหนด ไม่ใช่การจองช่วงเวลาในปฏิทิน',
      saveTaskButton: 'บันทึกงาน',
      scheduleCommitButton: 'จัดลงตารางเวลา',
      deleteTaskButton: 'ลบงานนี้',
      markDoneButton: 'ทำเสร็จแล้ว',
      reopenTaskButton: 'เปิดงานอีกครั้ง',
      completedStatusNote: 'สถานะงาน: ทำเสร็จแล้ว',
    },
    categories: {
      heading: 'หมวดหมู่กิจกรรม',
      subtitle: 'ตั้งสี ไอคอน และค่าเริ่มต้นเพื่อใช้สร้างกิจกรรมได้เร็วขึ้น การแก้ไขหรือเก็บถาวรจะไม่ทำลายประวัติเดิม',
      addCategory: 'เพิ่มหมวดหมู่',
      editCategory: 'แก้ไขหมวดหมู่',
      emptyBody: 'ยังไม่มีหมวดหมู่ที่สร้างเอง กด "เพิ่มหมวดหมู่" เพื่อเริ่มจัดระเบียบตารางของคุณ',
      labelField: 'ชื่อหมวดหมู่',
      labelPlaceholder: 'เช่น งานโฟกัส, สุขภาพ, พักผ่อน',
      colorField: 'สีหมวดหมู่',
      iconField: 'ไอคอน',
      durationField: 'ระยะเวลาเริ่มต้น',
      minutesSuffix: 'นาที',
      defaultReminderField: 'ตั้งค่าเตือนเริ่มต้น',
      sharingSuggestionField: 'ค่าแนะนำการแชร์สำหรับอนาคต',
      sharingSuggestionNote: 'เป็นเพียงค่าแนะนำสำหรับอนาคตเท่านั้น ไม่มีการแชร์หรือเผยแพร่กิจกรรมโดยอัตโนมัติ',
      visibilityPrivate: 'ส่วนตัวเท่านั้น',
      visibilityBusyOnly: 'แนะนำแสดงแค่ไม่ว่าง',
      visibilityPermitted: 'แนะนำแชร์รายละเอียดเมื่ออนุญาต',
      openToJoinSuggestion: 'แนะนำเปิดชวนเพื่อน (ยังไม่เปิดใช้งาน)',
      archiveButton: 'เก็บถาวร',
      unarchiveButton: 'นำกลับมาใช้',
      archivedHeading: 'หมวดหมู่ที่เก็บถาวรแล้ว',
      archivedNotice: 'หมวดหมู่ที่เก็บถาวรจะไม่แสดงตอนสร้างรายการใหม่ แต่ประวัติกิจกรรมเดิมยังอ่านชื่อและสีเดิมได้ครบถ้วน',
      colorNames: {
        blue: 'น้ำเงิน',
        orange: 'ส้ม',
        lime: 'เขียวมะนาว',
        brown: 'น้ำตาล',
      },
    },
    backup: {
      heading: 'สำรองและกู้คืนข้อมูลส่วนตัว',
      description: 'ส่งออกพื้นที่ตารางปัจจุบันเป็นไฟล์ JSON หรือกู้คืนจากไฟล์สำรองเข้าสู่พื้นที่ใหม่แยกต่างหากโดยไม่ทับข้อมูลเดิม',
      privateNotesWarning: 'ไฟล์สำรองมีโน้ตส่วนตัวและสถานที่ที่คุณบันทึกไว้ กรุณาเก็บรักษาไฟล์ในที่ปลอดภัย',
      exportButton: 'ดาวน์โหลดไฟล์สำรอง (.json)',
      exportDemoDisabled: 'ไม่สามารถส่งออกโหมดตัวอย่างเป็นไฟล์สำรองส่วนตัวได้ กรุณาสลับไปที่ตารางจริงก่อน',
      exportSuccess: 'ส่งออกไฟล์สำรองเรียบร้อยแล้ว',
      importHeading: 'กู้คืนจากไฟล์สำรอง',
      importChooseFile: 'เลือกไฟล์สำรอง (.json)',
      importHint: 'ระบบจะตรวจสอบความถูกต้องและแสดงสรุปก่อนสร้างพื้นที่ใหม่เสมอ (รองรับไฟล์ไม่เกิน 5 MB)',
      dryRunTitle: 'ตรวจสอบไฟล์สำรองผ่านแล้ว — พร้อมกู้คืนเป็นพื้นที่ใหม่',
      dryRunExportedAt: 'วันที่ส่งออก',
      dryRunZone: 'เขตเวลาต้นทาง',
      dryRunCategories: 'หมวดหมู่',
      dryRunActivities: 'กิจกรรม',
      dryRunTasks: 'งาน',
      dryRunRoutines: 'รูทีน/เทมเพลต',
      dryRunNotesPresent: 'พบโน้ตส่วนตัวในไฟล์สำรองนี้',
      dryRunRemindersResetNote: 'การกู้คืนจะเก็บประวัติการทำสำเร็จเดิมไว้ แต่จะคงสถานะการแจ้งเตือนพื้นหลังไว้ที่ปิด',
      newWorkspaceNameLabel: 'ชื่อพื้นที่ใหม่ที่จะสร้าง',
      confirmRestoreButton: 'ยืนยันกู้คืนเป็นพื้นที่ใหม่',
      cancelRestoreButton: 'ยกเลิก',
      restoreSuccess: (label) => `กู้คืนข้อมูลเข้าสู่พื้นที่ใหม่ "${label}" เรียบร้อยแล้ว`,
    },
    pwa: {
      installHeading: 'ติดตั้งแอปบนอุปกรณ์',
      installButton: 'ติดตั้ง Yompaa ลงเครื่อง',
      installedBadge: 'กำลังใช้งานแบบแอปที่ติดตั้งแล้ว',
      iosInstallButton: 'วิธีเพิ่มลงหน้าจอโฮม (iPhone / iPad)',
      iosModalTitle: 'เพิ่ม Yompaa ลงหน้าจอโฮม',
      iosStep1: '1. แตะปุ่ม "แชร์" (สี่เหลี่ยมมีลูกศรชี้ขึ้น) ที่แถบด้านล่างของ Safari',
      iosStep2: '2. เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)',
      iosStep3: '3. แตะ "เพิ่ม" ที่มุมขวาบนเพื่อเปิดใช้งานเต็มหน้าจอ',
      desktopHint: 'สามารถติดตั้งผ่านเมนูเบราว์เซอร์ (Install App) เมื่อเปิดใช้งานบนโดเมน HTTPS ที่รองรับ',
    },
    foregroundCue: {
      heading: 'ทดสอบข้อความเตือนขณะเปิดหน้าจอ',
      body: 'สาธิตการแจ้งเตือนเฉพาะตอนเปิดแท็บนี้เท่านั้น ไม่ขอสิทธิ์แจ้งเตือนอัตโนมัติตอนโหลดหน้า และไม่ใช่นาฬิกาปลุกออฟไลน์',
      triggerButton: 'ทดลองเตือนเฉพาะหน้าจอนี้',
      dismissButton: 'รับทราบ',
      activeBannerTitle: 'แจ้งเตือนตัวอย่าง (เฉพาะขณะเปิดหน้าจอเท่านั้น)',
      activeBannerBody:
        'นี่คือข้อความเตือนแบบ Foreground-only ในแท็บที่เปิดอยู่ ไม่รับประกันการแจ้งเตือนเมื่อปิดแอป ล็อกหน้าจอ หรือออฟไลน์ (D-REM=A)',
    },
    capabilities: {
      heading: 'ความพร้อมของเบราว์เซอร์และข้อจำกัดที่ตรวจพบ',
      intro:
        'รายงานสิ่งที่ตรวจสอบได้จริงในสภาพแวดล้อมปัจจุบันเท่านั้น ไม่มีการขอสิทธิ์แจ้งเตือนอัตโนมัติ และระบุรายการที่ต้องทดสอบบนมือถือจริงไว้อย่างชัดเจน',
      recheckButton: 'ตรวจสอบอีกครั้ง',
      runtimeSectionHeading: 'ข้อมูลสภาพแวดล้อมที่ตรวจพบจริง',
      originLabel: 'ต้นทาง (Origin)',
      secureContextLabel: 'บริบทปลอดภัย (HTTPS/Localhost)',
      zoneLabel: 'เขตเวลาของเครื่อง',
      notificationPermLabel: 'สิทธิ์แจ้งเตือนปัจจุบัน (อ่านอย่างเดียว)',
      derivedReminderStateLabel: 'สถานะการแจ้งเตือนปัจจุบัน',
      standaloneLabel: 'เปิดแบบติดตั้งแอป (Standalone)',
      probesHeading: 'ผลการตรวจสอบ API ในเบราว์เซอร์นี้',
      deviceMatrixHeading: 'รายการที่ยังไม่ทดสอบบนอุปกรณ์จริง (NOT RUN)',
      deviceMatrixIntro:
        'การผ่านการทดสอบบนเครื่องพัฒนาหรือเบราว์เซอร์จำลองไม่สามารถใช้แทนการทดสอบบนมือถือจริงได้ โดยเฉพาะ iPhone Home Screen และโหมดประหยัดพลังงาน',
      statusLabels: {
        available: 'พบ API',
        unavailable: 'ไม่รองรับ',
        restricted: 'จำกัดในบริบทนี้',
        notRun: 'NOT RUN',
      },
      portsHeading: 'อินเทอร์เฟซที่นิยามไว้สำหรับ D-REM=A / D-SYNC=A (ยังไม่เปิดใช้งานใน P1)',
      portsIntro:
        'นิยามสัญญาเชื่อมต่อไว้ในโค้ดโดเมนเพื่อเตรียมพร้อมสำหรับ P3/P4 โดยยังไม่เปิดการอัปโหลดคลาวด์และไม่ส่ง Push',
      portsItems: [
        {
          label: 'PrivateCloudSyncPort (D-SYNC=A)',
          value: 'ปิดใช้งานใน P1 · การเข้าสู่ระบบในอนาคตจะไม่อัปโหลดตารางในเครื่องโดยอัตโนมัติ',
        },
        {
          label: 'BestEffortPushPort (D-REM=A)',
          value: 'ปิดใช้งานใน P1 · ต้องอาศัยพื้นที่ที่ผู้ใช้ยินยอมซิงก์ + การอนุญาตอุปกรณ์แยกต่างหากใน P3',
        },
        {
          label: 'SingleOccurrencePublicationPort (P4)',
          value: 'ปิดใช้งานใน P1 · แชร์เฉพาะกิจกรรมที่เลือกแยกจากการอัปโหลดทั้งปฏิทิน',
        },
      ],
      probeCopy: {
        indexeddb: {
          title: 'IndexedDB และพื้นที่จัดเก็บในเบราว์เซอร์',
          limitationNote:
            'P1 บันทึกข้อมูลตารางจริงลง IndexedDB แบบ transactional พร้อมการย้ายเวอร์ชันและการตรวจจับข้อมูลชนกันระหว่างแท็บ แม้ขอ persistent storage แล้ว เบราว์เซอร์ก็ไม่ใช่ระบบสำรองข้อมูล',
        },
        'service-worker': {
          title: 'Service Worker และโครงสร้าง PWA',
          limitationNote:
            'Service Worker ของ P1 แคชเฉพาะไฟล์โครงสร้างแอป (static shell) เท่านั้น ไม่แคชข้อมูลส่วนตัวหรือ API และไม่ใช่ตัวตั้งเวลาปลุกถาวร',
        },
        'pwa-install': {
          title: 'การติดตั้ง PWA / โหมดเต็มหน้าจอ',
          limitationNote:
            'iOS Safari ไม่มีอีเวนต์ beforeinstallprompt และต้องให้ผู้ใช้เพิ่มลงหน้าจอโฮมเอง ต้องทดสอบการติดตั้งจริงบนอุปกรณ์และโดเมนเป้าหมาย',
        },
        notifications: {
          title: 'การแจ้งเตือนและ Web Push (D-REM=A)',
          limitationNote:
            'Chrome ยกเลิก Notification Triggers แล้ว ใน P1 บันทึกเฉพาะค่าความต้องการเตือนไว้ในเครื่องและมีตัวอย่างเตือนขณะเปิดหน้าจอเท่านั้น Web Push ออนไลน์อยู่ใน P3',
        },
      },
      deviceMatrixCopy: {
        'dev-ios-home-push': {
          scenario: 'การส่ง Web Push บน iPhone Safari หลังติดตั้งลงหน้าจอโฮม (Home Screen)',
          targetPlatform: 'iPhone จริง (iOS Safari Home Screen)',
          reason: 'ต้องใช้อุปกรณ์ iOS จริง โดเมน HTTPS และระบบส่ง Push ของ P3',
        },
        'dev-android-push': {
          scenario: 'การรับแจ้งเตือนบน Android Chrome ทั้งในเบราว์เซอร์และแอปที่ติดตั้ง',
          targetPlatform: 'Android จริง (Chrome)',
          reason: 'ต้องใช้อุปกรณ์ Android จริง โดเมน HTTPS และระบบส่ง Push ของ P3',
        },
        'dev-locked-offline': {
          scenario: 'พฤติกรรมขณะล็อกหน้าจอ ออฟไลน์ตอนถึงเวลา และการตัดข้อความหมดอายุเมื่อกลับมาออนไลน์',
          targetPlatform: 'Android และ iPhone จริง',
          reason: 'ไม่สามารถจำลองให้เชื่อถือได้ในเบราว์เซอร์พัฒนา ต้องทดสอบบนเครื่องจริงใน P3',
        },
        'dev-os-power': {
          scenario: 'ผลกระทบจากโหมดประหยัดพลังงาน (Low Power Mode / Doze / การจำกัดการทำงานเบื้องหลัง)',
          targetPlatform: 'Android และ iPhone จริง',
          reason: 'การจำกัดพลังงานต่างกันตามผู้ผลิตและเวอร์ชัน OS ต้องวัดผลบนเครื่องจริง',
        },
        'dev-revoke-race': {
          scenario: 'การเลื่อน/ยกเลิกเวลาก่อนถึงกำหนด สิทธิ์ Push หมดอายุ และการสลับอุปกรณ์หลัก',
          targetPlatform: 'Android, iPhone และเดสก์ท็อป',
          reason: 'ต้องอาศัยเวิร์กเกอร์ส่งแจ้งเตือนและวงจรอายุ Subscription จริงใน P3',
        },
      },
    },
    settings: {
      heading: 'ตั้งค่าและข้อมูลในเครื่อง',
      workspaceHeading: 'พื้นที่ตารางเวลา (Workspaces)',
      workspaceDescription: 'สลับระหว่างตารางส่วนตัวบนเครื่อง พื้นที่ที่กู้คืนจากไฟล์สำรอง หรือเปิดโหมดตัวอย่างแยกต่างหาก',
      newWorkspacePlaceholder: 'ตั้งชื่อพื้นที่ใหม่ เช่น แพลนส่วนตัว 2',
      createWorkspaceButton: 'สร้างพื้นที่ใหม่',
      openDemoButton: 'เปิดโหมดตัวอย่างชั่วคราว',
      exitDemoButton: 'ออกจากโหมดตัวอย่าง',
      activeTag: 'กำลังใช้งาน',
      storageHeading: 'สถานะพื้นที่จัดเก็บในเบราว์เซอร์',
      storageStatusLabel: 'สิทธิ์จัดเก็บถาวรของเบราว์เซอร์ (Persistent Storage)',
      storagePersistedYes: 'เบราว์เซอร์อนุมัติการจัดเก็บแบบถาวรแล้ว',
      storagePersistedNo: 'ยังเป็นแบบ Best-Effort (เบราว์เซอร์อาจล้างเมื่อพื้นที่เครื่องเหลือน้อย)',
      storagePersistedUnknown: 'ไม่รองรับการตรวจสอบในเบราว์เซอร์นี้',
      storageUsageLabel: 'พื้นที่ที่ใช้งานโดยประมาณ',
      requestPersistButton: 'ขอสิทธิ์รักษาข้อมูลจากเบราว์เซอร์',
      storageNotBackupWarning:
        'หมายเหตุสำคัญ: แม้เบราว์เซอร์จะอนุมัติ Persistent Storage แต่พื้นที่จัดเก็บในเบราว์เซอร์ไม่ใช่ระบบสำรองข้อมูล กรุณาดาวน์โหลดไฟล์สำรอง JSON เป็นระยะ',
      themeHeading: 'โหมดสีหน้าจอ',
      themeOptions: {
        system: 'ตามระบบ',
        light: 'สว่าง (ขาว)',
        dark: 'มืด',
      },
      languageHeading: 'ภาษาอินเทอร์เฟซ',
      developerDisclosureTitle: 'ข้อมูลระบบสำหรับผู้พัฒนาและความพร้อม (P0–P1)',
      developerDisclosureSubtitle: 'ตรวจสอบ API เบราว์เซอร์ ทดสอบเตือนขณะเปิดหน้าจอ สถาปัตยกรรมที่สรุปแล้ว และเงื่อนไขเปิดตัว',
      decisionsHeading: 'การตัดสินใจสถาปัตยกรรมที่สรุปแล้ว',
      decisionsIntro:
        'บันทึกเป็นข้อยุติตั้งแต่วันที่ 26 พ.ย. 2026 ไม่สร้างโหมดคู่ขนาน B และพัฒนาแบบใช้ในเครื่องก่อน (P0–P2)',
      decisionRows: [
        {
          id: 'D-REM=A',
          status: 'เลือกแล้ว',
          summary:
            'PWA พร้อม Web Push แบบ best-effort เมื่อออนไลน์ และแจ้งข้อจำกัดอย่างตรงไปตรงมา ไม่สัญญาการปลุกแม่นยำแบบออฟไลน์',
        },
        {
          id: 'D-SYNC=A',
          status: 'เลือกแล้ว',
          summary:
            'ซิงก์ตารางส่วนตัวขึ้นคลาวด์เฉพาะเมื่อผู้ใช้ตรวจสอบขอบเขตและยืนยันเอง การเข้าสู่ระบบอย่างเดียวไม่อัปโหลดตารางในเครื่อง',
        },
      ],
      deferredHeading: 'ขอบเขตเฟสถัดไป (ยังไม่เปิดใช้งานใน P1)',
      deferredIntro:
        'แสดงสถานะตามจริงแทนการใส่ปุ่มจำลอง เพื่อไม่ให้เข้าใจผิดว่าฟีเจอร์เหล่านี้พร้อมใช้งานแล้ว',
      deferredRows: [
        {
          area: 'บันทึกถาวรใน IndexedDB และสำรอง/กู้คืนไฟล์ JSON',
          phase: 'P1',
          status: 'เปิดใช้งานแล้วใน P1 (บันทึกในเครื่องเท่านั้น ไม่มีคลาวด์)',
        },
        {
          area: 'ตัวจัดการเทมเพลตและรูทีนใน UI',
          phase: 'P2',
          status: 'ลอจิกโดเมนพร้อมแล้ว · UI การสร้าง/แก้ไขรูทีนอยู่ใน P2',
        },
        {
          area: 'บัญชีผู้ใช้ ซิงก์คลาวด์แบบเลือกเอง และ Web Push ออนไลน์',
          phase: 'P3',
          status: 'นิยามอินเทอร์เฟซแล้ว · ยังไม่เชื่อมต่อแบ็กเอนด์หรือส่งข้อมูล',
        },
        {
          area: 'เพื่อน แชร์กิจกรรมแบบขอไปด้วยคน (Open to Join)',
          phase: 'P4',
          status: 'ยังไม่เปิดใช้งานใน P1 (ไม่มีฟีดเพื่อนจำลอง)',
        },
        {
          area: 'ลิงก์แขก โพลเลือกวัน การ์ดแชร์ และระบบชำระเงิน',
          phase: 'P5–P6',
          status: 'ยังไม่เปิดใช้งานใน P1',
        },
      ],
      gatesHeading: 'เงื่อนไขเปิดตัวที่ยังคงเปิดอยู่',
      gatesRows: [
        { id: 'D-COST', status: 'OPEN', scope: 'เพดานค่าใช้จ่ายและภูมิภาคคลาวด์ก่อนเปิดใช้ P3' },
        { id: 'D-AGE', status: 'OPEN', scope: 'เกณฑ์อายุผู้ใช้งานและฐานกฎหมายก่อนเปิดเบต้าภายนอก' },
        { id: 'D-BILL', status: 'OPEN', scope: 'ข้อเสนอ ราคา ผู้ให้บริการชำระเงิน และภาษีก่อน P6' },
        { id: 'D-ASSET', status: 'OPEN', scope: 'ไฟล์มาสคอตคาปิบาร่าและสิทธิ์ใช้งานจริง (ใช้ตัวอักษรและสัญลักษณ์เรขาคณิตชั่วคราว)' },
      ],
    },
    common: {
      yes: 'ใช่',
      no: 'ไม่ใช่',
      close: 'ปิด',
      cancel: 'ยกเลิก',
      save: 'บันทึก',
      demoOnlyTag: 'ตัวอย่าง',
      defaultWorkspaceLabel: 'ตารางของฉัน',
      restoredWorkspacePrefix: 'กู้คืน',
    },
  },
  en: {
    brandName: 'Yompaa',
    nav: {
      today: 'Today',
      categories: 'Categories',
      settings: 'Settings',
      primaryNavLabel: 'Yompaa main navigation',
    },
    status: {
      savedOnDevice: 'Saved on this device',
      demoSandboxBadge: 'Temporary Demo Mode',
      offlineBadge: 'Offline · local schedule available',
      outdatedTabTitle: 'Another tab updated local storage',
      outdatedTabBody: 'Reload this tab before saving further changes to prevent conflicts.',
      reloadTabButton: 'Reload tab',
      updateBannerTitle: 'A new app version is ready',
      updateBannerBody: 'Your locally saved schedule will stay intact when you update.',
      updateBlockedUnsaved: 'Save or discard your current unsaved edits before applying the update.',
      applyUpdateButton: 'Update now',
      laterButton: 'Later',
      storageErrorTitle: 'Unable to save to this device',
      storageRetryButton: 'Retry storage',
      storageQuotaHint: 'Browser storage quota is full. Export a backup and free browser storage before retrying. Your current input has been preserved.',
      storageUnavailableHint: 'Durable browser storage is unavailable in this context. Yompaa will not pretend saves succeeded.',
      storageMigrationHint: 'Local storage upgrade failed safely without wiping existing data.',
      storageBlockedHint: 'Another open Yompaa tab is holding an older storage version. Close or reload other tabs and retry.',
      storageIncompatibleHint: 'Local data belongs to a newer version of Yompaa. Refresh to load the latest version.',
      storageAbortedHint: 'The save transaction was aborted before commit. Existing data remains intact; please retry.',
    },
    today: {
      heading: 'My Schedule',
      addActivity: 'Add activity',
      addFirstActivity: 'Add your first activity',
      copyDay: 'Copy day',
      returnToToday: 'Today',
      prevWeek: 'Previous week',
      nextWeek: 'Next week',
      pickDateLabel: 'Pick date',
      demoBannerTitle: 'Separate Demo Sandbox',
      demoBannerBody:
        'Items here are temporary demonstration data isolated from your saved local schedule. Resetting or clearing demo data never touches your real schedule.',
      returnToMySchedule: 'Return to my schedule',
      resetDemo: 'Reset demo',
      clearDemo: 'Clear demo',
      sectionTimeline: 'Timed Schedule',
      sectionAllDay: 'All-Day',
      sectionTasks: 'Unscheduled Tasks',
      addTask: 'Add task',
      emptyScheduleTitle: 'Nothing scheduled for this day',
      emptyScheduleBody:
        'Start planning your day. Everything stays private and saved directly on this device.',
      emptyDemoBody: 'Demo items cleared. Select "Reset demo" to restore the sample data.',
      emptyTasksBody: 'No unscheduled tasks right now.',
      privateLabel: 'Private',
      allDayLabel: 'All day',
      overnightLabel: 'Overnight',
      overlapWarning: 'Overlaps another block',
      completedLabel: 'Done',
      plannedLabel: 'Planned',
      reminderPrefSavedOnly: 'Reminder preference saved (background delivery unavailable)',
      editButton: 'Edit',
      duplicateButton: 'Duplicate',
      deleteButton: 'Delete',
      scheduleTaskButton: 'Schedule',
      linkedToScheduleTag: 'Scheduled',
      dueDatePrefix: 'Due',
      completedTasksDisclosure: (count) => `Completed tasks (${count})`,
      reopenTaskButton: 'Reopen',
      gapLabel: 'Unscheduled',
      gapAddAction: 'Add',
      gapAddAria: (range) => `Add activity for ${range}`,
      gapBelowMinNote: 'Shorter than 1 minute — below minimum duration',
      emptyDaySubtleHint:
        'Tap the unscheduled interval above or press "Add activity" to start planning privately on this device.',
      nowMarkerLabel: (clock) => `Now ${clock}`,
    },
    editor: {
      createTitle: 'New Activity',
      editTitle: 'Edit Activity',
      titleLabel: 'Title',
      titlePlaceholder: 'e.g. Deep work, Gym, Dinner',
      dateSummaryLabel: 'Date',
      changeDateButton: 'Change date',
      timeLengthModeLabel: 'Length control',
      durationModeOption: 'Duration',
      endTimeModeOption: 'End time',
      durationMinutesLabel: 'Duration (min)',
      moreDetailsButton: 'More details',
      hideDetailsButton: 'Hide details',
      moreDetailsHint: 'Category · Date · All-day · Notes · Reminder',
      gapContextNotice: (range, maxDuration) =>
        `Adding in unscheduled gap ${range} (${maxDuration} available)`,
      scheduleKindLabel: 'Schedule type',
      timedOption: 'Timed block',
      allDayOption: 'All day',
      startDateLabel: 'Start date',
      startTimeLabel: 'Start time',
      endDateLabel: 'End date',
      endTimeLabel: 'End time',
      allDayDaysLabel: 'Number of days',
      overnightNotice: (s, e) => `Overnight block: starts ${s} and ends ${e}`,
      makeOvernightButton: 'Set overnight (+1 day)',
      categoryLabel: 'Category (optional)',
      noCategoryOption: 'No category',
      archivedCategoryTag: 'Archived',
      locationLabel: 'Location (private)',
      locationPlaceholder: 'Optional',
      notesLabel: 'Notes (private)',
      notesPlaceholder: 'Kept privately on this device',
      busyLabel: 'Count this block as busy',
      reminderLabel: 'Save reminder preference for this activity',
      reminderOffsetLabel: 'Minutes before',
      reminderHonestNote:
        'Saves your local preference only. Background push notifications when the app is closed or locked are not active yet.',
      overlapWarningTitle: 'This time overlaps with existing activities:',
      overlapConfirmCheckbox: 'I understand the overlap and want to save anyway',
      validationTitleRequired: 'Please enter an activity title.',
      validationEndAfterStart: 'End date and time must be strictly after start date and time.',
      validationDurationPositive: 'Duration must be at least 1 minute.',
      validationOverlapConfirmRequired: 'Please confirm the overlap checkbox before saving.',
      revalidatedOverlapNotice:
        'Your schedule changed recently and this time now overlaps another item. Review and confirm before saving.',
      conflictTitle: 'Updated in another tab',
      conflictBody: 'Your draft is preserved below. Choose whether to load the latest saved version or save your draft over it.',
      conflictLatestLabel: 'Latest saved version:',
      conflictLoadLatest: 'Load latest',
      conflictKeepDraft: 'Save my draft',
      unsavedConfirmMessage: 'You have unsaved changes. Discard them?',
      discardChanges: 'Discard',
      keepEditing: 'Keep editing',
      saveButton: 'Save activity',
      savingButton: 'Saving...',
      cancelButton: 'Cancel',
      deleteActivityButton: 'Delete activity',
      deleteConfirmTitle: 'Delete activity',
      deleteConfirmBody: 'This block is linked to a task. Choose what to do with the linked task:',
      deleteKeepTask: 'Delete block only (keep task unscheduled)',
      deleteWithTask: 'Delete both block and task',
      deleteConfirmAction: 'Confirm delete',
    },
    duplicate: {
      activityTitle: 'Duplicate Activity to Another Day',
      dayTitle: 'Copy Day to Another Date',
      targetDateLabel: 'Target date',
      previewHeading: 'Preview of new items',
      emptySource: 'No activities on this day to copy.',
      overnightTag: 'Overnight',
      overlapTag: 'Overlaps existing block',
      conflictPolicyLabel: 'When an item overlaps on the target date',
      skipOverlaps: 'Skip overlapping items',
      keepOverlaps: 'Copy all items even if overlapping',
      privateResetNote: 'Copied items always start private and marked as planned.',
      confirmButton: 'Confirm copy',
      successNotice: (created, skipped) =>
        skipped > 0
          ? `Copied ${created} item(s) (${skipped} overlapping item(s) skipped).`
          : `Copied ${created} item(s).`,
    },
    taskModal: {
      createTitle: 'New Task',
      editTitle: 'Edit Task',
      scheduleTitle: 'Schedule Task into Calendar',
      titleLabel: 'Task title',
      titlePlaceholder: 'e.g. Send invoice, Buy coffee beans',
      dueDateLabel: 'Due date (optional)',
      dueDateHint: 'A due date is not a timed calendar block until you schedule it.',
      saveTaskButton: 'Save task',
      scheduleCommitButton: 'Add to schedule',
      deleteTaskButton: 'Delete task',
      markDoneButton: 'Mark completed',
      reopenTaskButton: 'Reopen task',
      completedStatusNote: 'Task status: Completed',
    },
    categories: {
      heading: 'Categories',
      subtitle: 'Configure colors, icons, and defaults for faster planning. Editing or archiving preserves historical items.',
      addCategory: 'Add category',
      editCategory: 'Edit category',
      emptyBody: 'No custom categories yet. Create one to color-code and speed up daily planning.',
      labelField: 'Category name',
      labelPlaceholder: 'e.g. Deep Work, Health, Personal',
      colorField: 'Color',
      iconField: 'Icon',
      durationField: 'Default duration',
      minutesSuffix: 'min',
      defaultReminderField: 'Default reminder preference',
      sharingSuggestionField: 'Future sharing suggestion',
      sharingSuggestionNote: 'Suggestion only — never publishes or shares activities automatically.',
      visibilityPrivate: 'Private only',
      visibilityBusyOnly: 'Suggest busy-only',
      visibilityPermitted: 'Suggest permitted details',
      openToJoinSuggestion: 'Suggest Open to Join (inactive)',
      archiveButton: 'Archive',
      unarchiveButton: 'Restore',
      archivedHeading: 'Archived Categories',
      archivedNotice: 'Archived categories are hidden for new activities while keeping past activities readable.',
      colorNames: {
        blue: 'Blue',
        orange: 'Orange',
        lime: 'Lime',
        brown: 'Brown',
      },
    },
    backup: {
      heading: 'Personal Backup & Restore',
      description: 'Export the active local workspace as a JSON file, or validate and restore a backup into a new separate workspace without overwriting existing schedules.',
      privateNotesWarning: 'Backups include private notes and locations. Store exported files in a trusted location.',
      exportButton: 'Download backup (.json)',
      exportDemoDisabled: 'Demo sandbox cannot be exported as a personal backup. Switch to a real schedule first.',
      exportSuccess: 'Personal backup downloaded.',
      importHeading: 'Restore from backup file',
      importChooseFile: 'Choose backup file (.json)',
      importHint: 'Files are strictly validated and previewed before creating a new workspace (max 5 MB).',
      dryRunTitle: 'Backup validated — ready to restore into a new workspace',
      dryRunExportedAt: 'Exported at',
      dryRunZone: 'Source time zone',
      dryRunCategories: 'Categories',
      dryRunActivities: 'Activities',
      dryRunTasks: 'Tasks',
      dryRunRoutines: 'Routines / Templates',
      dryRunNotesPresent: 'This backup contains private notes.',
      dryRunRemindersResetNote: 'Restore preserves completion history while keeping background reminder delivery disabled.',
      newWorkspaceNameLabel: 'Name for the new restored workspace',
      confirmRestoreButton: 'Restore into new workspace',
      cancelRestoreButton: 'Cancel',
      restoreSuccess: (label) => `Backup restored into new workspace "${label}".`,
    },
    pwa: {
      installHeading: 'Install App on Device',
      installButton: 'Install Yompaa',
      installedBadge: 'Running as installed app',
      iosInstallButton: 'Add to Home Screen (iPhone / iPad)',
      iosModalTitle: 'Add Yompaa to Home Screen',
      iosStep1: '1. Tap the Share button at the bottom of Safari.',
      iosStep2: '2. Scroll down and select "Add to Home Screen".',
      iosStep3: '3. Tap "Add" in the top right to launch standalone.',
      desktopHint: 'You can install via your browser menu when opened on a supported HTTPS origin.',
    },
    foregroundCue: {
      heading: 'Foreground-Only Cue Demonstration',
      body: 'Demonstrates an in-tab visual cue only while this page is open. Never requests notification permission on load and is not an offline alarm.',
      triggerButton: 'Trigger foreground-only cue',
      dismissButton: 'Dismiss',
      activeBannerTitle: 'Foreground-Only Demo Cue',
      activeBannerBody:
        'Displayed only because this tab is open. Not a qualified background notification or exact offline alarm (D-REM=A).',
    },
    capabilities: {
      heading: 'Browser Capabilities & Observed Limitations',
      intro:
        'Reports only what can actually be inspected in this browser runtime. Notification permission is read-only (never prompted on load) and real-device checks remain NOT RUN.',
      recheckButton: 'Re-inspect runtime',
      runtimeSectionHeading: 'Observed Runtime Environment',
      originLabel: 'Origin',
      secureContextLabel: 'Secure context (HTTPS/Localhost)',
      zoneLabel: 'Detected time zone',
      notificationPermLabel: 'Notification permission (read-only)',
      derivedReminderStateLabel: 'Derived reminder state',
      standaloneLabel: 'Standalone installed display mode',
      probesHeading: 'Browser API Inspection',
      deviceMatrixHeading: 'Real-Device Checks Remaining NOT RUN',
      deviceMatrixIntro:
        'Desktop preview checks cannot verify physical mobile OS behavior, especially iPhone Home Screen Web Push, locked/offline states, and power restrictions.',
      statusLabels: {
        available: 'API Present',
        unavailable: 'Unavailable',
        restricted: 'Restricted here',
        notRun: 'NOT RUN',
      },
      portsHeading: 'Defined Interfaces for D-REM=A / D-SYNC=A (Inactive in P1)',
      portsIntro:
        'Domain port interfaces are defined for P3/P4 without activating uploads, provisioning a backend, or sending push notifications.',
      portsItems: [
        {
          label: 'PrivateCloudSyncPort (D-SYNC=A)',
          value: 'Inactive in P1 · Sign-in alone never uploads a pre-existing local planner',
        },
        {
          label: 'BestEffortPushPort (D-REM=A)',
          value: 'Inactive in P1 · Requires opted-in synced workspace + separate device auth in P3',
        },
        {
          label: 'SingleOccurrencePublicationPort (P4)',
          value: 'Inactive in P1 · Deliberate single-occurrence sharing independent of full upload',
        },
      ],
      probeCopy: {
        indexeddb: {
          title: 'IndexedDB & Browser Storage',
          limitationNote:
            'P1 stores real schedules transactionally in IndexedDB with numbered migrations and multi-tab version checks. Even with persistent storage, browser storage is not a backup.',
        },
        'service-worker': {
          title: 'Service Worker & PWA Shell',
          limitationNote:
            'P1 service worker caches explicit app-owned static shell assets only — never private data or API routes — and is not a durable timer.',
        },
        'pwa-install': {
          title: 'PWA Installation / Display Mode',
          limitationNote:
            'iOS Safari does not expose beforeinstallprompt and requires manual Add to Home Screen. Standalone installability must be verified on real target devices.',
        },
        notifications: {
          title: 'Notifications & Web Push (D-REM=A)',
          limitationNote:
            'Chrome Notification Triggers is discontinued. P1 saves local reminder preferences and offers a foreground-only cue demo; best-effort online Web Push belongs to P3.',
        },
      },
      deviceMatrixCopy: {
        'dev-ios-home-push': {
          scenario: 'iPhone Safari Home Screen Web Push (installed standalone mode, permission, tap-to-open)',
          targetPlatform: 'Physical iPhone (iOS Safari Home Screen)',
          reason: 'Requires physical iOS device, HTTPS target origin, and P3 Web Push backend.',
        },
        'dev-android-push': {
          scenario: 'Android Chrome browser & installed PWA push delivery (open, hidden, closed app)',
          targetPlatform: 'Physical Android (Chrome)',
          reason: 'Requires physical Android device, HTTPS target origin, and P3 Web Push backend.',
        },
        'dev-locked-offline': {
          scenario: 'Locked phone, offline at due time, reconnection expiry, and stale-alert drop',
          targetPlatform: 'Physical Android + iPhone',
          reason: 'Cannot be simulated credibly in desktop/headless preview; P3 device qualification required.',
        },
        'dev-os-power': {
          scenario: 'OS battery saver / Low Power Mode / Doze / background restriction delay envelope',
          targetPlatform: 'Physical Android + iPhone',
          reason: 'OS power managers vary by manufacturer and require real-device observation.',
        },
        'dev-revoke-race': {
          scenario: 'Reschedule/cancel near due time & subscription expiry / primary device switch',
          targetPlatform: 'Physical Android + iPhone + Desktop',
          reason: 'Requires P3 durable server dispatch worker and real push subscription lifecycle.',
        },
      },
    },
    settings: {
      heading: 'Settings & Local Storage',
      workspaceHeading: 'Local Workspaces',
      workspaceDescription: 'Switch between your private local schedules, restored backup workspaces, or the separate demo sandbox.',
      newWorkspacePlaceholder: 'New workspace name, e.g. Personal 2',
      createWorkspaceButton: 'Create workspace',
      openDemoButton: 'Open separate demo sandbox',
      exitDemoButton: 'Exit demo sandbox',
      activeTag: 'Active',
      storageHeading: 'Browser Storage Status',
      storageStatusLabel: 'Persistent Storage Status',
      storagePersistedYes: 'Persistent storage granted by browser',
      storagePersistedNo: 'Best-effort storage (browser may evict under storage pressure)',
      storagePersistedUnknown: 'Inspection unavailable in this browser',
      storageUsageLabel: 'Estimated usage',
      requestPersistButton: 'Request persistent storage',
      storageNotBackupWarning:
        'Important: Even when persistent storage is granted, browser storage is not a backup. Download JSON backups periodically.',
      themeHeading: 'Appearance Theme',
      themeOptions: {
        system: 'System',
        light: 'Light (White)',
        dark: 'Dark',
      },
      languageHeading: 'Interface Language',
      developerDisclosureTitle: 'Developer Diagnostics & Scope (P0–P1)',
      developerDisclosureSubtitle: 'Runtime capability checks, foreground-only cue demo, settled decisions, and open launch gates',
      decisionsHeading: 'Settled Architecture Decisions',
      decisionsIntro:
        'Recorded as settled on 2026-11-26. Former B alternatives are not implemented as parallel modes; P0–P2 remain local-first.',
      decisionRows: [
        {
          id: 'D-REM=A',
          status: 'Selected',
          summary:
            'PWA with best-effort online Web Push and honest limitations; no exact offline-alarm promise.',
        },
        {
          id: 'D-SYNC=A',
          status: 'Selected',
          summary:
            'Private planner cloud sync only after explicit user opt-in to the previewed workspace/scope. Sign-in alone never uploads local data.',
        },
      ],
      deferredHeading: 'Roadmap Scope Status (P1 Active)',
      deferredIntro:
        'Shown transparently instead of fake working controls so preview state is never misrepresented.',
      deferredRows: [
        {
          area: 'Durable IndexedDB storage & JSON backup export/import',
          phase: 'P1',
          status: 'Active in P1 (local device storage only, no cloud sync)',
        },
        {
          area: 'Template & routine editor UI',
          phase: 'P2',
          status: 'Domain proofs active · full authoring UI scheduled for P2',
        },
        {
          area: 'Accounts, opt-in cloud sync, and online Web Push worker',
          phase: 'P3',
          status: 'Interfaces defined · no live backend or upload activated in P1',
        },
        {
          area: 'Mutual friends & Open to Join participation',
          phase: 'P4',
          status: 'Not active in P1 (no fake social feed or friend counters)',
        },
        {
          area: 'Guest links, date polls, share cards, and billing',
          phase: 'P5–P6',
          status: 'Not active in P1',
        },
      ],
      gatesHeading: 'Remaining Launch Gates Preserved',
      gatesRows: [
        { id: 'D-COST', status: 'OPEN', scope: 'Cloud budget ceiling, provider account & region before P3' },
        { id: 'D-AGE', status: 'OPEN', scope: 'Pilot eligibility & legal basis before external beta' },
        { id: 'D-BILL', status: 'OPEN', scope: 'Paid offer, pricing, provider & tax treatment before P6' },
        { id: 'D-ASSET', status: 'OPEN', scope: 'Licensed capybara mascot artwork & brand clearance (wordmark & geometric mark used now)' },
      ],
    },
    common: {
      yes: 'Yes',
      no: 'No',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      demoOnlyTag: 'Demo',
      defaultWorkspaceLabel: 'My Schedule',
      restoredWorkspacePrefix: 'Restored',
    },
  },
};

export function formatDisplayDate(isoDate: ISODate, locale: AppLocale, zone: IanaZone): string {
  const dt = DateTime.fromISO(isoDate, { zone });
  if (!dt.isValid) return isoDate;
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: zone,
  }).format(dt.toJSDate());
}

export function formatShortDayChip(isoDate: ISODate, locale: AppLocale, zone: IanaZone): string {
  const dt = DateTime.fromISO(isoDate, { zone });
  if (!dt.isValid) return isoDate;
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: zone,
  }).format(dt.toJSDate());
}

export function formatWeekdayShort(isoDate: ISODate, locale: AppLocale, zone: IanaZone): string {
  const dt = DateTime.fromISO(isoDate, { zone });
  if (!dt.isValid) return isoDate;
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB', {
    weekday: 'short',
    timeZone: zone,
  }).format(dt.toJSDate());
}

export function format24HourClock(instantIso: string, zone: IanaZone): string {
  const dt = DateTime.fromISO(instantIso, { zone });
  return dt.isValid ? dt.toFormat('HH:mm') : instantIso;
}

export function formatDurationText(durationMinutes: number, locale: AppLocale): string {
  if (durationMinutes < 1) {
    return locale === 'th' ? 'น้อยกว่า 1 นาที' : '< 1 min';
  }
  const totalMin = Math.round(durationMinutes);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;

  if (locale === 'th') {
    if (hours === 0) return `${mins} นาที`;
    if (mins === 0) return `${hours} ชม.`;
    return `${hours} ชม. ${mins} นาที`;
  }

  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

