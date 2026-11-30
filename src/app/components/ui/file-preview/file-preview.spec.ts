import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { FilePreview } from './file-preview';
import { provideTestDefaults } from '../../../../testing/test-providers';

describe('FilePreview', () => {
  let component: FilePreview;
  let fixture: ComponentFixture<FilePreview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilePreview],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(FilePreview);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('links a full URL as is', async () => {
    fixture.componentRef.setInput('file', 'https://example.com/files/document.pdf');
    await fixture.whenStable();

    expect(component.isExternal()).toBe(true);
    expect(component.url()).toBe('https://example.com/files/document.pdf');
    expect(component.filetype()).toBe('pdf');
    expect(component.filename()).toBe('document.pdf');
  });

  it('opens a key of the files service through a presigned URL', async () => {
    fixture.componentRef.setInput('file', '12/medical_certificate/3f9c0a6b1d2e-certificat.PDF');
    await fixture.whenStable();
    const opened = { location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);
    const event = new Event('click', { cancelable: true });

    expect(component.url()).toBeNull();
    expect(component.filetype()).toBe('pdf');

    component.preview(event);

    expect(event.defaultPrevented).toBe(true);
    const request = TestBed.inject(HttpTestingController).expectOne('http://api.test/membership/file/download');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ file: '12/medical_certificate/3f9c0a6b1d2e-certificat.PDF' });
    request.flush({ success: true, url: 'https://files.test/api/12/medical_certificate/x.pdf?X-Files-Signature=s' });

    expect(opened.location.href).toBe('https://files.test/api/12/medical_certificate/x.pdf?X-Files-Signature=s');
  });

  it('closes the opened window when the API fails', async () => {
    fixture.componentRef.setInput('file', '12/identity_photo/abc-photo.jpg');
    await fixture.whenStable();
    const opened = { location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);

    expect(component.filetype()).toBe('image');
    component.preview(new Event('click', { cancelable: true }));
    TestBed.inject(HttpTestingController)
      .expectOne('http://api.test/membership/file/download')
      .flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(opened.close).toHaveBeenCalled();
    expect(opened.location.href).toBe('');
  });
});
